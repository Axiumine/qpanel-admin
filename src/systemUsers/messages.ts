import type { CombinedError } from 'urql'

import { codeOf, ERROR_CODE } from '@/api/errors'
import { SERVER_GONE } from '@/servers/messages'

export const SYSTEM_USER_REFUSED = 'The system user was not saved: a value was refused. Check the fields and save again.'
export const SYSTEM_USER_NAME_TAKEN = 'This server already has a system user of that name. Choose another name.'
export const SYSTEM_USER_GONE = 'This system user no longer exists. Reload the page.'
export const SYSTEM_USER_SAVE_UNAVAILABLE = 'Could not save the system user. Try again in a moment.'
export const SYSTEM_USER_DELETE_UNAVAILABLE = 'Could not delete the system user. Try again in a moment.'

/** Why `createSystemUser` refused: a `NOT_FOUND` there is the server. */
export const systemUserCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SYSTEM_USER_REFUSED
    case ERROR_CODE.conflict:
      return SYSTEM_USER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SYSTEM_USER_SAVE_UNAVAILABLE
  }
}

/** Why `updateSystemUser` refused: a `NOT_FOUND` there is the user. */
export const systemUserUpdateFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SYSTEM_USER_GONE : systemUserCreateFailure(error)

/** Why `deleteSystemUser` refused. */
export const systemUserDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SYSTEM_USER_GONE : SYSTEM_USER_DELETE_UNAVAILABLE
