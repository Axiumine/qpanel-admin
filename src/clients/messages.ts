import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/**
 * What the client pages say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/registrars/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 */
export const CLIENTS_LOAD_UNAVAILABLE = 'Could not load the clients. Try again in a moment.'
export const CLIENT_LOAD_UNAVAILABLE = 'Could not load the client. Try again in a moment.'
export const CLIENT_GONE = 'This client no longer exists. Reload the page.'
export const CLIENT_REFUSED = 'The client was not saved: a value was refused. Check the fields and save again.'
export const CLIENT_SAVE_UNAVAILABLE = 'Could not save the client. Try again in a moment.'
export const CLIENT_HOLDS_DOMAINS = 'This client holds domains: archive it instead.'
export const CLIENT_DELETE_UNAVAILABLE = 'Could not delete the client. Try again in a moment.'
export const CLIENT_ARCHIVE_UNAVAILABLE = 'Could not archive the client. Try again in a moment.'
export const CLIENT_UNARCHIVE_UNAVAILABLE = 'Could not unarchive the client. Try again in a moment.'
export const NOTE_GONE = 'This note no longer exists. Reload the page.'
export const NOTE_REFUSED = 'The note was not saved: it must have 1 to 10000 characters.'
export const NOTE_SAVE_UNAVAILABLE = 'Could not save the note. Try again in a moment.'
export const NOTE_DELETE_UNAVAILABLE = 'Could not delete the note. Try again in a moment.'

/** Why `client(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const clientLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CLIENT_GONE : CLIENT_LOAD_UNAVAILABLE

/** Why `createClient` or `updateClient` refused. */
export const clientSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return CLIENT_REFUSED
    case ERROR_CODE.notFound:
      return CLIENT_GONE
    default:
      return CLIENT_SAVE_UNAVAILABLE
  }
}

/** Why `deleteClient` refused. `CONFLICT` is a client that still holds domains: the page offers to archive it instead. */
export const clientDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return CLIENT_HOLDS_DOMAINS
    case ERROR_CODE.notFound:
      return CLIENT_GONE
    default:
      return CLIENT_DELETE_UNAVAILABLE
  }
}

/** Why `archiveClient` refused. */
export const clientArchiveFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CLIENT_GONE : CLIENT_ARCHIVE_UNAVAILABLE

/** Why `unarchiveClient` refused. */
export const clientUnarchiveFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CLIENT_GONE : CLIENT_UNARCHIVE_UNAVAILABLE

/** Why `addClientNote` or `updateClientNote` refused: the client or the note is gone, or the body is not 1 to 10000 characters. */
export const noteSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return NOTE_REFUSED
    case ERROR_CODE.notFound:
      return NOTE_GONE
    default:
      return NOTE_SAVE_UNAVAILABLE
  }
}

/** Why `deleteClientNote` refused. */
export const noteDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? NOTE_GONE : NOTE_DELETE_UNAVAILABLE
