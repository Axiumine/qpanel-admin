import type { SubdomainNewDatabaseUserInput } from '@gql/adminResource/graphql'

import { accountSchema } from '@/accounts/schemas'
import { databaseSentences } from '@/databases/messages'
import { ADDRESS_DRAFT_TWICE, draftSentences, SERVICE_DRAFT_TWICE } from '@/domains/messages'
import type { ServiceFormValues, SubdomainFormValues } from '@/domains/schemas'
import { serviceSchema } from '@/domains/schemas'
import type { EngineName } from '@/instances/engines'

/**
 * What the form of a new subdomain holds until it is saved: the subdomain's own fields, its services, and the database users it will
 * use. Nothing of it exists in the service before the one save that makes it all.
 */

/** An existing database user the new subdomain will use: its id, and what the list calls it. */
export interface LinkedDraft {
  readonly id: string
  readonly name: string
}

/** A database user that is made with the subdomain: what the list calls it and says of it, and what the service is sent (with the password). */
export interface NewUserDraft {
  readonly name: string
  /** The engine of the instance its database is on: the list says the engine's words for it. */
  readonly engine: EngineName
  /** The roles it will be given, as the list says them. */
  readonly roles: readonly string[]
  readonly input: SubdomainNewDatabaseUserInput
}

/** Everything `createSubdomain` is given beside the domain. */
export interface NewSubdomain extends SubdomainFormValues {
  readonly services: ServiceFormValues[]
  readonly idAppDatabaseUsers: string[]
  readonly newDatabaseUsers: SubdomainNewDatabaseUserInput[]
}

/**
 * What tells a new user from the others of the same form, which is what the service would refuse twice: a user that brings a database
 * by the database (its instance and name), a user of an existing database by that database and the username.
 */
export const newUserKey = ({ newDatabase, idAppDatabase, username }: SubdomainNewDatabaseUserInput): string =>
  newDatabase == null ? `user ${String(idAppDatabase)} ${username}` : `database ${newDatabase.idDbInstance} ${newDatabase.name}`

/** Whether the new subdomain starts with anything of its own: what a refusal of the save may be about, beside the label. */
export const hasContents = ({ services, idAppDatabaseUsers, newDatabaseUsers }: NewSubdomain): boolean =>
  services.length + idAppDatabaseUsers.length + newDatabaseUsers.length > 0

/*
 * The service refuses a whole new subdomain for one entry and does not say which, so the forms of an entry refuse what they can know
 * themselves, beside the field. Names are compared exactly, as the database compares them. The service checks all of it again.
 */

/** A host as the database compares it: `localhost` is `127.0.0.1`, and an IPv6 address is one however it is written. */
const comparedHost = (host: string): string => {
  if (host === 'localhost') return '127.0.0.1'

  return host.includes(':') ? new URL(`http://[${host}]`).hostname : host
}

/**
 * Where a service listens, as one text, or `null` when it names no host or no port: such a service takes no address from another. A
 * host always has a server (`serviceSchema`).
 */
const addressOf = ({ idServer, host, port }: ServiceFormValues): string | null =>
  host === null || port === null ? null : [idServer, comparedHost(host), port].join(' ')

const sameAddress = (one: ServiceFormValues, other: ServiceFormValues): boolean => {
  const address = addressOf(one)

  return address !== null && address === addressOf(other)
}

/** The rules of one more service of a new subdomain: a service's own, then that no service listed has its name or its address. */
export const draftServiceSchema = (listed: readonly ServiceFormValues[]) =>
  serviceSchema
    .refine((service) => !listed.some((other) => other.name === service.name), { path: ['name'], message: SERVICE_DRAFT_TWICE })
    .refine((service) => !listed.some((other) => sameAddress(service, other)), { path: ['port'], message: ADDRESS_DRAFT_TWICE })

/** A database that exists, as far as a new user of it has to know. */
interface ExistingDatabase {
  readonly id: string
  readonly users: readonly { readonly username: string }[]
}

/**
 * The rules of a new user of a database that exists: an account's own, then that neither the database nor a user listed for it has the
 * username.
 */
export const draftUserSchema = (engine: EngineName, database: ExistingDatabase, listed: readonly NewUserDraft[]) =>
  accountSchema(engine)
    .refine(({ username }) => !database.users.some((user) => user.username === username), {
      path: ['username'],
      message: databaseSentences(engine).userNameTaken
    })
    .refine(({ username }) => !listed.some(({ input }) => input.idAppDatabase === database.id && input.username === username), {
      path: ['username'],
      message: draftSentences(engine).usernameTwice
    })

/** An instance, as far as a new database on it has to know. */
interface ExistingInstance {
  readonly id: string
  readonly engine: EngineName
  readonly appDatabases: readonly { readonly name: string }[]
}

/**
 * Why a new database cannot be made on this instance under `name`: the instance has one with that name, or a user listed here already
 * makes one. `null` when it can.
 */
export const newDatabaseClash = (instance: ExistingInstance, name: string, listed: readonly NewUserDraft[]): string | null => {
  if (instance.appDatabases.some((database) => database.name === name))
    return databaseSentences(instance.engine).databaseNameTaken

  const made = listed.some(({ input }) => input.newDatabase?.idDbInstance === instance.id && input.newDatabase.name === name)

  return made ? draftSentences(instance.engine).databaseTwice : null
}
