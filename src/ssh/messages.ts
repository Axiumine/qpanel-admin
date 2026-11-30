import type { CombinedError } from '@urql/core'

import { REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { codeOf, ERROR_CODE, isRateLimited } from '@/api/errors'
import { SERVER_GONE } from '@/servers/messages'

/**
 * What the SSH page says when the service refuses, in this file's words and not the service's: one fixed sentence per code, never the
 * service's text and never a name or a value. ⚠️ Nothing here may name a secret, a secret id or a username.
 */
export const SERVER_LOAD_UNAVAILABLE = 'Could not load the server. Try again in a moment.'

export const ENDPOINT_REFUSED = 'The SSH address was refused: check the fields and the host to pass through.'
export const ENDPOINT_SAVE_UNAVAILABLE = 'Could not save the SSH address. Try again in a moment.'
export const ENDPOINT_GONE = 'This server has no SSH address any more.'
export const ENDPOINT_IN_USE = 'Another server is reached through this one. Change that route first.'
export const ENDPOINT_DELETE_UNAVAILABLE = 'Could not delete the SSH address. Try again in a moment.'
export const JUMP_USERS_UNAVAILABLE = 'Could not load the users to pass through. Try again in a moment.'

export const SSH_USER_REFUSED = 'The user was refused: check the fields.'
export const SSH_USER_NAME_TAKEN = 'This server already has a user of that name.'
export const SSH_USER_GONE = 'This user no longer exists.'
export const SSH_USER_SAVE_UNAVAILABLE = 'Could not save the user. Try again in a moment.'
export const SSH_USER_IN_USE = 'Another server is reached through this user. Change that route first.'
export const SSH_USER_DELETE_UNAVAILABLE = 'Could not delete the user. Try again in a moment.'

export const SSH_KEY_REFUSED = 'The key was refused: check the fields.'
export const SSH_KEY_LABEL_TAKEN = 'This user already has a key with that label.'
export const SSH_KEY_GONE = 'This key no longer exists.'
export const SSH_KEY_SAVE_UNAVAILABLE = 'Could not save the key. Try again in a moment.'
export const SSH_KEY_DELETE_UNAVAILABLE = 'Could not delete the key. Try again in a moment.'

export const SSH_SECRET_GONE = 'This secret is no longer stored.'
export const SSH_REVEAL_UNAVAILABLE = 'Could not reveal the secret. Try again in a moment.'

export const SSH_COMMANDS_UNWRITABLE = 'No command can be written for this user. Check the server name and the key locations.'
export const SSH_COMMANDS_NEED_ADDRESS = 'Add the SSH address of this server to get the commands.'

/** Why `setSshEndpoint` refused: a `NOT_FOUND` there is the server. */
export const endpointSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return ENDPOINT_REFUSED
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return ENDPOINT_SAVE_UNAVAILABLE
  }
}

/** Why `deleteSshEndpoint` refused. `CONFLICT` is another server reached through this one. */
export const endpointDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return ENDPOINT_IN_USE
    case ERROR_CODE.notFound:
      return ENDPOINT_GONE
    default:
      return ENDPOINT_DELETE_UNAVAILABLE
  }
}

/** Why `createSshUser` refused: a `NOT_FOUND` there is the server. */
export const sshUserCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_USER_REFUSED
    case ERROR_CODE.conflict:
      return SSH_USER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SSH_USER_SAVE_UNAVAILABLE
  }
}

/** Why `updateSshUser` refused: a `NOT_FOUND` there is the user. */
export const sshUserUpdateFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SSH_USER_GONE : sshUserCreateFailure(error)

/** Why `deleteSshUser` refused. */
export const sshUserDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return SSH_USER_IN_USE
    case ERROR_CODE.notFound:
      return SSH_USER_GONE
    default:
      return SSH_USER_DELETE_UNAVAILABLE
  }
}

/** Why `createSshKey` refused: a `NOT_FOUND` there is the user. */
export const sshKeyCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_KEY_REFUSED
    case ERROR_CODE.conflict:
      return SSH_KEY_LABEL_TAKEN
    case ERROR_CODE.notFound:
      return SSH_USER_GONE
    default:
      return SSH_KEY_SAVE_UNAVAILABLE
  }
}

/** Why `updateSshKey` refused: a `NOT_FOUND` there is the key. */
export const sshKeyUpdateFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SSH_KEY_GONE : sshKeyCreateFailure(error)

/** Why `deleteSshKey` refused. */
export const sshKeyDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SSH_KEY_GONE : SSH_KEY_DELETE_UNAVAILABLE

/** Why `revealSecret` refused a secret of SSH access. */
export const sshRevealFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return REVEAL_RATE_LIMITED

  return codeOf(error) === ERROR_CODE.notFound ? SSH_SECRET_GONE : SSH_REVEAL_UNAVAILABLE
}
