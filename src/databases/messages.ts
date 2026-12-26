import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'
import { INSTANCE_GONE } from '@/instances/messages'

/**
 * What the application database panels say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/accounts/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 * ⚠️ Nothing here may name a password, a secret id or a username.
 */
export const DATABASE_GONE = 'This database no longer exists. Reload the page.'
export const DATABASE_REFUSED = 'The database was not saved: its name was refused. Change it and save again.'
export const DATABASE_NAME_TAKEN = 'A database with this name already exists on the instance. Choose another name.'
export const DATABASE_SAVE_UNAVAILABLE = 'Could not save the database. Try again in a moment.'
export const DATABASE_DELETE_UNAVAILABLE = 'Could not delete the database. Try again in a moment.'

export const USER_GONE = 'This user no longer exists. Reload the page.'
export const USER_REFUSED = 'The user was not saved: a value was refused. Check the fields and save again.'
export const USER_NAME_TAKEN = 'A user with this name already exists on the database. Choose another username.'
export const USER_SAVE_UNAVAILABLE = 'Could not save the user. Try again in a moment.'
export const USER_DELETE_UNAVAILABLE = 'Could not delete the user. Try again in a moment.'

export const LINK_GONE = 'The subdomain or the user no longer exists. Reload the page.'
export const LINK_UNAVAILABLE = 'Could not link the user. Try again in a moment.'
export const UNLINK_UNAVAILABLE = 'Could not unlink the user. Try again in a moment.'
export const CREATED_NOT_LINKED = 'The user was created, but it could not be linked. Link it with "Link existing user".'

export const DATABASES_LOAD_UNAVAILABLE = 'Could not load the databases of the instance. Try again in a moment.'

export const CONNECTION_GONE = 'This user no longer exists, so there is nothing to connect to.'
export const CONNECTION_LOAD_UNAVAILABLE = 'Could not load the connection details. Try again in a moment.'
export const CONNECTION_UNWRITABLE = 'These connection details cannot be written. Check the instance and the user name.'

/** Why `createAppDatabase` refused: a `NOT_FOUND` there is the instance it goes on, and `CONFLICT` is a name the instance has. */
export const databaseCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return DATABASE_REFUSED
    case ERROR_CODE.conflict:
      return DATABASE_NAME_TAKEN
    case ERROR_CODE.notFound:
      return INSTANCE_GONE
    default:
      return DATABASE_SAVE_UNAVAILABLE
  }
}

/** Why `updateAppDatabase` refused: a `NOT_FOUND` there is the database itself. */
export const databaseUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return DATABASE_REFUSED
    case ERROR_CODE.conflict:
      return DATABASE_NAME_TAKEN
    case ERROR_CODE.notFound:
      return DATABASE_GONE
    default:
      return DATABASE_SAVE_UNAVAILABLE
  }
}

/** Why `deleteAppDatabase` refused. */
export const databaseDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? DATABASE_GONE : DATABASE_DELETE_UNAVAILABLE

/** Why `createAppDatabaseUser` refused: a `NOT_FOUND` there is the database it goes on, and `CONFLICT` is a username the database has. */
export const userCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return USER_REFUSED
    case ERROR_CODE.conflict:
      return USER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return DATABASE_GONE
    default:
      return USER_SAVE_UNAVAILABLE
  }
}

/** Why `updateAppDatabaseUser` refused: a `NOT_FOUND` there is the user itself. */
export const userUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return USER_REFUSED
    case ERROR_CODE.conflict:
      return USER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return USER_GONE
    default:
      return USER_SAVE_UNAVAILABLE
  }
}

/** Why `deleteAppDatabaseUser` refused. */
export const userDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? USER_GONE : USER_DELETE_UNAVAILABLE

/** Why `linkSubdomainDatabaseUser` refused: a `NOT_FOUND` is the subdomain or the user, whichever vanished. */
export const linkFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? LINK_GONE : LINK_UNAVAILABLE

/** Why `unlinkSubdomainDatabaseUser` refused: only a malformed id is `NOT_FOUND`, and the link is gone either way. */
export const unlinkFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? LINK_GONE : UNLINK_UNAVAILABLE

/** Why a connection panel could not be filled: the credential is gone (deleted from another tab), or the service could not be asked. */
export const connectionLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CONNECTION_GONE : CONNECTION_LOAD_UNAVAILABLE
