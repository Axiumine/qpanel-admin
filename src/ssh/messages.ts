import type { KnockSequenceKind } from '@gql/adminResource/graphql'
import type { CombinedError } from '@urql/core'

import { REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { codeOf, ERROR_CODE, isRateLimited } from '@/api/errors'
import { SERVER_GONE } from '@/servers/messages'
import { SSH_IDENTITIES_PER_USER_MAX } from '@/ssh/schemas'

/**
 * What the SSH page says when the service refuses, in this file's words and not the service's: one fixed sentence per code, never the
 * service's text and never a name or a value. ⚠️ Nothing here may name a secret, a secret id or a username.
 */
export const SERVER_LOAD_UNAVAILABLE = 'Could not load the server. Try again in a moment.'

export const ENDPOINT_REFUSED = 'The SSH address was not saved: check the fields and the host to pass through, and save again.'
export const ENDPOINT_SAVE_UNAVAILABLE = 'Could not save the SSH address. Try again in a moment.'
export const ENDPOINT_GONE = 'This server has no SSH address any more. Reload the page.'
export const ENDPOINT_IN_USE = 'Another server is reached through this one. Change that route first.'
export const ENDPOINT_DELETE_UNAVAILABLE = 'Could not delete the SSH address. Try again in a moment.'
export const JUMP_USERS_UNAVAILABLE = 'Could not load the users to pass through. Try again in a moment.'

export const SSH_USER_REFUSED = 'The user was not saved: a value was refused. Check the fields and save again.'
export const SSH_USER_NAME_TAKEN = 'This server already has a user of that name. Choose another name.'
export const SSH_USER_GONE = 'This user no longer exists. Reload the page.'
export const SSH_USER_SAVE_UNAVAILABLE = 'Could not save the user. Try again in a moment.'
export const SSH_USER_IN_USE = 'Another server is reached through this user. Change that route first.'
export const SSH_USER_DELETE_UNAVAILABLE = 'Could not delete the user. Try again in a moment.'

export const SSH_KEY_REFUSED = 'The key was not saved: a value was refused. Check the fields and save again.'
export const SSH_KEY_LABEL_TAKEN = 'This user already has a key with that label. Choose another label.'
export const SSH_KEY_GONE = 'This key no longer exists. Reload the page.'
export const SSH_KEY_SAVE_UNAVAILABLE = 'Could not save the key. Try again in a moment.'
export const SSH_KEY_DELETE_UNAVAILABLE = 'Could not delete the key. Try again in a moment.'

export const SSH_ADDRESSES_REFUSED = 'The addresses were not saved: a value was refused. Check the fields and save again.'
export const SSH_ADDRESSES_LABEL_TAKEN = 'Two addresses have the same label. Give each its own.'
export const SSH_ADDRESSES_SAVE_UNAVAILABLE = 'Could not save the addresses. Try again in a moment.'

export const SSH_HOST_KEY_REFUSED = 'The host key was not added: check the line and try again.'
export const SSH_HOST_KEY_TAKEN = 'This server already has that host key. Paste another one, or close the form.'
export const SSH_HOST_KEY_GONE = 'This host key is no longer recorded. Reload the page.'
export const SSH_HOST_KEY_SAVE_UNAVAILABLE = 'Could not add the host key. Try again in a moment.'
export const SSH_HOST_KEY_DELETE_UNAVAILABLE = 'Could not delete the host key. Try again in a moment.'

export const SSH_IDENTITIES_LOAD_UNAVAILABLE = 'Could not load the SSH identities. Try again in a moment.'
export const SSH_IDENTITY_REFUSED = 'The identity was not saved: a value was refused. Check the fields and save again.'
export const SSH_IDENTITY_LABEL_TAKEN = 'There is already an identity with that label. Choose another label.'
export const SSH_IDENTITY_GONE = 'This identity no longer exists. Reload the page.'
export const SSH_IDENTITY_SAVE_UNAVAILABLE = 'Could not save the identity. Try again in a moment.'
export const SSH_IDENTITY_IN_USE = 'SSH users are linked to this identity. Unlink it from them first.'
export const SSH_IDENTITY_DELETE_UNAVAILABLE = 'Could not delete the identity. Try again in a moment.'

export const SSH_LINK_GONE = 'This user or this identity no longer exists. Reload the page.'
export const SSH_LINK_REFUSED = `The list was refused: one of the identities was deleted, or the user would have more than ${String(SSH_IDENTITIES_PER_USER_MAX)}. Reload the page and try again.`
export const SSH_LINK_UNAVAILABLE = 'Could not change the shared identities. Try again in a moment.'

export const SSH_SECRET_GONE = 'This secret is no longer stored. Reload the page.'
export const SSH_REVEAL_UNAVAILABLE = 'Could not reveal the secret. Try again in a moment.'

export const SSH_COMMANDS_UNWRITABLE = 'No command can be written for this user. Check the server name and the key locations.'
export const SSH_COMMANDS_NEED_ADDRESS = 'Add the SSH address of this server to get the commands.'

export const KNOCK_REFUSED =
  'The knock was refused. qPanel sends it only to a server reached directly, and only a sequence it can send in 25 seconds: its pauses, and half a second for each TCP port.'
export const KNOCK_RATE_LIMITED = 'Too many knocks in a short time. Wait a while and try again.'
export const KNOCK_UNAVAILABLE = 'Could not send the knock. Try again in a moment.'

/** What is said once the service has sent a knock: that the packets left, never that the port answered. */
export const knockSent = (sequence: KnockSequenceKind, serverName: string): string =>
  sequence === 'OPEN'
    ? `The opening knock packets were sent to ${serverName}. This does not show that the port is open.`
    : `The closing knock packets were sent to ${serverName}. This does not show that the port is closed.`

/** Why `knockServer` refused. */
export const knockFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return KNOCK_RATE_LIMITED

  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return KNOCK_REFUSED
    // The service looks for the server's SSH address, so this is said of a server that is gone as well.
    case ERROR_CODE.notFound:
      return ENDPOINT_GONE
    default:
      return KNOCK_UNAVAILABLE
  }
}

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

/** Why `createSshIdentity` or `updateSshIdentity` refused: a `NOT_FOUND` there is the identity. */
export const sshIdentitySaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_IDENTITY_REFUSED
    case ERROR_CODE.conflict:
      return SSH_IDENTITY_LABEL_TAKEN
    case ERROR_CODE.notFound:
      return SSH_IDENTITY_GONE
    default:
      return SSH_IDENTITY_SAVE_UNAVAILABLE
  }
}

/** Why `deleteSshIdentity` refused. `CONFLICT` is a user still linked to it. */
export const sshIdentityDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return SSH_IDENTITY_IN_USE
    case ERROR_CODE.notFound:
      return SSH_IDENTITY_GONE
    default:
      return SSH_IDENTITY_DELETE_UNAVAILABLE
  }
}

/** Why `setSshUserIdentities` refused. */
export const sshLinkFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_LINK_REFUSED
    case ERROR_CODE.notFound:
      return SSH_LINK_GONE
    default:
      return SSH_LINK_UNAVAILABLE
  }
}

/** Why `setSshAddresses` refused: a `NOT_FOUND` there is the server. */
export const addressesSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_ADDRESSES_REFUSED
    case ERROR_CODE.conflict:
      return SSH_ADDRESSES_LABEL_TAKEN
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SSH_ADDRESSES_SAVE_UNAVAILABLE
  }
}

/** Why `addSshHostKey` refused: a `NOT_FOUND` there is the server. */
export const hostKeyAddFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return SSH_HOST_KEY_REFUSED
    case ERROR_CODE.conflict:
      return SSH_HOST_KEY_TAKEN
    case ERROR_CODE.notFound:
      return SERVER_GONE
    default:
      return SSH_HOST_KEY_SAVE_UNAVAILABLE
  }
}

/** Why `deleteSshHostKey` refused. */
export const hostKeyDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? SSH_HOST_KEY_GONE : SSH_HOST_KEY_DELETE_UNAVAILABLE
export const SSH_KNOWN_HOSTS_UNAVAILABLE =
  'No known_hosts line can be written for these keys. Check the addresses of the server.'
