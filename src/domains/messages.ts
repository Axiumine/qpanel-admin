import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'
import type { EngineName } from '@/instances/engines'
import type { EngineWords } from '@/instances/words'
import { ENGINE_WORDS, PLAIN_WORDS } from '@/instances/words'

/**
 * What the domain pages say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/clients/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 */
export const DOMAINS_LOAD_UNAVAILABLE = 'Could not load the domains. Try again in a moment.'
export const LAN_DOMAINS_LOAD_UNAVAILABLE = 'Could not load the LAN websites. Try again in a moment.'
export const DOMAIN_LOAD_UNAVAILABLE = 'Could not load the domain. Try again in a moment.'
export const DOMAIN_GONE = 'This domain no longer exists. Reload the page.'
export const DOMAIN_REFUSED = 'The domain was not saved: a value was refused. Check the fields and save again.'
export const DOMAIN_EXISTS = 'A domain with this name already exists. Choose another name.'
export const DOMAIN_SAVE_UNAVAILABLE = 'Could not save the domain. Try again in a moment.'
export const DOMAIN_DELETE_UNAVAILABLE = 'Could not delete the domain. Try again in a moment.'

export const SUBDOMAIN_GONE = 'This subdomain no longer exists. Reload the page.'
export const SUBDOMAIN_REFUSED = 'The subdomain was not saved: check the label and save again.'
export const SUBDOMAIN_EXISTS = 'This domain already has a subdomain with that label. Choose another label.'
export const SUBDOMAIN_SAVE_UNAVAILABLE = 'Could not save the subdomain. Try again in a moment.'
export const SUBDOMAIN_DELETE_UNAVAILABLE = 'Could not delete the subdomain. Try again in a moment.'
export const SUBDOMAIN_CONTENTS_REFUSED =
  'The subdomain was not saved: check the label, the services and the database users, and save again.'
export const SUBDOMAIN_CONTENTS_TAKEN =
  'Something is already taken: the label, a service name, an address and port on a server, a database name or a username. Change it and save again.'

export const SERVICE_DRAFT_TWICE = 'Another service here already has that name. Choose another name.'
export const LINKED_DRAFT_TWICE = 'This user is already in the list. Choose another.'
export const ADDRESS_DRAFT_TWICE =
  'Another service here already uses this address and port on that server. Change the address or the port.'
/** Why a new user of the list cannot be added twice, in the engine's words (`ENGINE_WORDS`). */
const draftSentencesOf = ({ user, database, name }: EngineWords) => ({
  databaseTwice: `Another new ${user} here already makes a ${database} with that name. Add a second ${user} to it once the subdomain exists.`,
  usernameTwice: `Another new ${user} here already has that name on this ${database}. Choose another ${name}.`
})

export const draftSentences = (engine: EngineName) => draftSentencesOf(ENGINE_WORDS[engine])

export const DATABASE_DRAFT_TWICE = draftSentencesOf(PLAIN_WORDS).databaseTwice
export const USERNAME_DRAFT_TWICE = draftSentencesOf(PLAIN_WORDS).usernameTwice

export const SERVICE_GONE = 'This service no longer exists. Reload the page.'
export const SERVICE_REFUSED = 'The service was not saved: a value was refused. Check the fields and save again.'
export const SERVICE_TAKEN =
  'Already taken: this subdomain has a service with that name, or a service on that server uses the same IP (or localhost) and port. Change the name, the IP or the port.'
export const SERVICE_SAVE_UNAVAILABLE = 'Could not save the service. Try again in a moment.'
export const SERVICE_DELETE_UNAVAILABLE = 'Could not delete the service. Try again in a moment.'

/** Why `domain(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const domainLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? DOMAIN_GONE : DOMAIN_LOAD_UNAVAILABLE

/** Why `createDomain` or `updateDomain` refused. `CONFLICT` is a name another domain has. */
export const domainSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return DOMAIN_REFUSED
    case ERROR_CODE.conflict:
      return DOMAIN_EXISTS
    case ERROR_CODE.notFound:
      return DOMAIN_GONE
    default:
      return DOMAIN_SAVE_UNAVAILABLE
  }
}

/** Why `deleteDomain` refused. */
export const domainDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? DOMAIN_GONE : DOMAIN_DELETE_UNAVAILABLE

/**
 * Why `createSubdomain` refused: a `NOT_FOUND` there is the domain it goes under. The service names no field, so with services or
 * database users in the same save (`withContents`) the sentence names everything that may be refused or taken.
 */
export const subdomainCreateFailure = (error: CombinedError | undefined, withContents: boolean): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return withContents ? SUBDOMAIN_CONTENTS_REFUSED : SUBDOMAIN_REFUSED
    case ERROR_CODE.conflict:
      return withContents ? SUBDOMAIN_CONTENTS_TAKEN : SUBDOMAIN_EXISTS
    case ERROR_CODE.notFound:
      return DOMAIN_GONE
    default:
      return SUBDOMAIN_SAVE_UNAVAILABLE
  }
}

/** Why `updateSubdomain` refused: a `NOT_FOUND` there is the subdomain itself. */
export const subdomainUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SUBDOMAIN_REFUSED
    case ERROR_CODE.conflict:
      return SUBDOMAIN_EXISTS
    case ERROR_CODE.notFound:
      return SUBDOMAIN_GONE
    default:
      return SUBDOMAIN_SAVE_UNAVAILABLE
  }
}

/** Why `deleteSubdomain` refused. */
export const subdomainDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SUBDOMAIN_GONE : SUBDOMAIN_DELETE_UNAVAILABLE

/** Why `createService` refused: a `NOT_FOUND` there is the subdomain it goes under. */
export const serviceCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SERVICE_REFUSED
    case ERROR_CODE.conflict:
      return SERVICE_TAKEN
    case ERROR_CODE.notFound:
      return SUBDOMAIN_GONE
    default:
      return SERVICE_SAVE_UNAVAILABLE
  }
}

/** Why `updateService` refused: a `NOT_FOUND` there is the service itself. */
export const serviceUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SERVICE_REFUSED
    case ERROR_CODE.conflict:
      return SERVICE_TAKEN
    case ERROR_CODE.notFound:
      return SERVICE_GONE
    default:
      return SERVICE_SAVE_UNAVAILABLE
  }
}

/** Why `deleteService` refused. */
export const serviceDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SERVICE_GONE : SERVICE_DELETE_UNAVAILABLE
