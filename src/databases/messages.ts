import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'
import type { EngineName } from '@/instances/engines'
import { INSTANCE_GONE } from '@/instances/messages'
import type { EngineWords } from '@/instances/words'
import { capitalised, ENGINE_WORDS, PLAIN_WORDS } from '@/instances/words'

/**
 * What the application database panels say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/accounts/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 * ⚠️ Nothing here may name a password, a secret id or a username.
 */
/** The sentences about an application database and its users, in an engine's words (`ENGINE_WORDS`): Qdrant has collections and keys. */
const sentencesOf = ({ database, user, aUser, name, connectionName }: EngineWords) => ({
  databaseGone: `This ${database} no longer exists. Reload the page.`,
  databaseRefused: `The ${database} was not saved: its name was refused. Change it and save again.`,
  databaseNameTaken: `A ${database} with this name already exists on the instance. Choose another name.`,
  databaseSaveUnavailable: `Could not save the ${database}. Try again in a moment.`,
  databaseDeleteUnavailable: `Could not delete the ${database}. Try again in a moment.`,
  userGone: `This ${user} no longer exists. Reload the page.`,
  userRefused: `The ${user} was not saved: a value was refused. Check the fields and save again.`,
  userNameTaken: `${capitalised(aUser)} with this name already exists on the ${database}. Choose another ${name}.`,
  userSaveUnavailable: `Could not save the ${user}. Try again in a moment.`,
  userDeleteUnavailable: `Could not delete the ${user}. Try again in a moment.`,
  connectionUnwritable: `These connection details cannot be written. Check the instance and the ${connectionName}.`
})

/** The sentences of an engine, as the panels say them. */
export const databaseSentences = (engine: EngineName) => sentencesOf(ENGINE_WORDS[engine])

const PLAIN = sentencesOf(PLAIN_WORDS)

/** The same sentences for an engine with users and databases. */
export const DATABASE_GONE = PLAIN.databaseGone
export const DATABASE_REFUSED = PLAIN.databaseRefused
export const DATABASE_NAME_TAKEN = PLAIN.databaseNameTaken
export const DATABASE_SAVE_UNAVAILABLE = PLAIN.databaseSaveUnavailable
export const DATABASE_DELETE_UNAVAILABLE = PLAIN.databaseDeleteUnavailable

export const USER_GONE = PLAIN.userGone
export const USER_REFUSED = PLAIN.userRefused
export const USER_NAME_TAKEN = PLAIN.userNameTaken
export const USER_SAVE_UNAVAILABLE = PLAIN.userSaveUnavailable
export const USER_DELETE_UNAVAILABLE = PLAIN.userDeleteUnavailable

export const LINK_GONE = 'The subdomain or the user no longer exists. Reload the page.'
export const LINK_UNAVAILABLE = 'Could not link the user. Try again in a moment.'
export const UNLINK_UNAVAILABLE = 'Could not unlink the user. Try again in a moment.'
export const CREATED_NOT_LINKED = 'The user was created, but it could not be linked. Link it with "Link existing user".'

export const DATABASES_LOAD_UNAVAILABLE = 'Could not load the databases of the instance. Try again in a moment.'

export const CONNECTION_GONE = 'This user no longer exists, so there is nothing to connect to.'
export const CONNECTION_LOAD_UNAVAILABLE = 'Could not load the connection details. Try again in a moment.'
export const CONNECTION_UNWRITABLE = PLAIN.connectionUnwritable

/** Why `createAppDatabase` refused: a `NOT_FOUND` there is the instance it goes on, and `CONFLICT` is a name the instance has. */
export const databaseCreateFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return sentences.databaseRefused
    case ERROR_CODE.conflict:
      return sentences.databaseNameTaken
    case ERROR_CODE.notFound:
      return INSTANCE_GONE
    default:
      return sentences.databaseSaveUnavailable
  }
}

/** Why `updateAppDatabase` refused: a `NOT_FOUND` there is the database itself. */
export const databaseUpdateFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return sentences.databaseRefused
    case ERROR_CODE.conflict:
      return sentences.databaseNameTaken
    case ERROR_CODE.notFound:
      return sentences.databaseGone
    default:
      return sentences.databaseSaveUnavailable
  }
}

/** Why `deleteAppDatabase` refused. */
export const databaseDeleteFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  return codeOf(error) === ERROR_CODE.notFound ? sentences.databaseGone : sentences.databaseDeleteUnavailable
}

/** Why `createAppDatabaseUser` refused: a `NOT_FOUND` there is the database it goes on, and `CONFLICT` is a username the database has. */
export const userCreateFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return sentences.userRefused
    case ERROR_CODE.conflict:
      return sentences.userNameTaken
    case ERROR_CODE.notFound:
      return sentences.databaseGone
    default:
      return sentences.userSaveUnavailable
  }
}

/** Why `updateAppDatabaseUser` refused: a `NOT_FOUND` there is the user itself. */
export const userUpdateFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return sentences.userRefused
    case ERROR_CODE.conflict:
      return sentences.userNameTaken
    case ERROR_CODE.notFound:
      return sentences.userGone
    default:
      return sentences.userSaveUnavailable
  }
}

/** Why `deleteAppDatabaseUser` refused. */
export const userDeleteFailure = (error: CombinedError | undefined, engine: EngineName): string => {
  const sentences = databaseSentences(engine)

  return codeOf(error) === ERROR_CODE.notFound ? sentences.userGone : sentences.userDeleteUnavailable
}

/** Why `linkSubdomainDatabaseUser` refused: a `NOT_FOUND` is the subdomain or the user, whichever vanished. */
export const linkFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? LINK_GONE : LINK_UNAVAILABLE

/** Why `unlinkSubdomainDatabaseUser` refused: only a malformed id is `NOT_FOUND`, and the link is gone either way. */
export const unlinkFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? LINK_GONE : UNLINK_UNAVAILABLE

/** Why a connection panel could not be filled: the credential is gone (deleted from another tab), or the service could not be asked. */
export const connectionLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CONNECTION_GONE : CONNECTION_LOAD_UNAVAILABLE
