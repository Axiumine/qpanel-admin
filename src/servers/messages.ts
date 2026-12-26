import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'
import { DATACENTER_GONE } from '@/datacenters/messages'

/**
 * What the pages say about servers when the service refuses, in this file's words and not the service's (the same rule as
 * `src/datacenters/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 */
export const SERVERS_LOAD_UNAVAILABLE = 'Could not load the servers. Try again in a moment.'
export const SERVER_GONE = 'This server no longer exists. Reload the page.'
export const SERVER_REFUSED = 'The server was not saved: a value was refused. Check the fields and save again.'
export const SERVER_NAME_TAKEN = 'This datacenter already has a server of that name. Choose another name.'
export const SERVER_SAVE_UNAVAILABLE = 'Could not save the server. Try again in a moment.'
export const SERVER_IN_USE =
  'A service or a database node still runs on this server, or another server is reached through it. Move or delete those first.'
export const SERVER_DELETE_UNAVAILABLE = 'Could not delete the server. Try again in a moment.'
export const SERVER_OPTIONS_UNAVAILABLE = 'Could not load the servers to choose from. Try again in a moment.'

/** Why `createServer` refused: a `NOT_FOUND` there is the datacenter it goes in. */
export const serverCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SERVER_REFUSED
    case ERROR_CODE.conflict:
      return SERVER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return DATACENTER_GONE
    default:
      return SERVER_SAVE_UNAVAILABLE
  }
}

/** Why `updateServer` refused: a `NOT_FOUND` there is the server itself. */
export const serverUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SERVER_REFUSED
    case ERROR_CODE.conflict:
      return SERVER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SERVER_SAVE_UNAVAILABLE
  }
}

/** Why `deleteServer` refused. `CONFLICT` is a service or a database node on it, or a route through it: it has to change first. */
export const serverDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return SERVER_IN_USE
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SERVER_DELETE_UNAVAILABLE
  }
}
