import type { SubdomainNewDatabaseUserInput } from '@gql/adminResource/graphql'

import type { ServiceFormValues, SubdomainFormValues } from '@/domains/schemas'

/**
 * What the form of a new subdomain holds until it is saved: the subdomain's own fields, its services, and the database users it will
 * use. Nothing of it exists in the service before the one save that makes it all.
 */

/** An existing database user the new subdomain will use: its id, and what the list calls it. */
export interface LinkedDraft {
  readonly id: string
  readonly name: string
}

/** A database user that is made with the subdomain: what the list calls it, and what the service is sent (with the password). */
export interface NewUserDraft {
  readonly name: string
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
