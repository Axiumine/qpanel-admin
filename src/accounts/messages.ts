import { MASK } from '@axiumine/qpanel-common/connection/types'
import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE, isRateLimited } from '@/api/errors'
import { INSTANCE_GONE } from '@/instances/messages'

/**
 * What the account panel says when the service refuses, in this file's words and not the service's: one fixed sentence per code, never
 * the service's text and never a name or a value. ⚠️ Nothing here may name a password, a secret id or a username.
 */
export const ACCOUNT_GONE = 'This account no longer exists. Reload the page.'
export const ACCOUNT_REFUSED = 'The account was not saved: a value was refused. Check the fields and save again.'
export const ACCOUNT_SAVE_UNAVAILABLE = 'Could not save the account. Try again in a moment.'
export const ACCOUNT_DELETE_UNAVAILABLE = 'Could not delete the account. Try again in a moment.'

export const REVEAL_RATE_LIMITED = 'Too many reveals. Wait a minute.'
export const REVEAL_GONE = 'This password is no longer stored. Reload the page.'
export const REVEAL_UNAVAILABLE = 'Could not reveal the password. Try again in a moment.'
export const REVEAL_PASSWORD_REQUIRED = 'Type your password to show a stored one.'
export const COPIED = 'Copied.'
export const PASSWORD_COPIED = 'Password copied.'
export const NO_PASSWORD_STORED = 'No password stored'
export const COPY_UNAVAILABLE = 'Could not copy. Select the text and copy it yourself.'
export const COPYING = 'Copying…'
export const COPIED_WITHOUT_PASSWORD = `Copied. No password is saved: replace ${MASK} with it.`

/** A copy that needed the password and could not have it, with why. The masked text is not copied in its place. */
export const nothingCopied = (why: string): string => `Nothing was copied. ${why}`

/** Why `createDbAccount` refused: a `NOT_FOUND` there is the instance it goes on. */
export const accountCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return ACCOUNT_REFUSED
    case ERROR_CODE.notFound:
      return INSTANCE_GONE
    default:
      return ACCOUNT_SAVE_UNAVAILABLE
  }
}

/** Why `updateDbAccount` refused: a `NOT_FOUND` there is the account itself. */
export const accountUpdateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return ACCOUNT_REFUSED
    case ERROR_CODE.notFound:
      return ACCOUNT_GONE
    default:
      return ACCOUNT_SAVE_UNAVAILABLE
  }
}

/** Why `deleteDbAccount` refused. */
export const accountDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? ACCOUNT_GONE : ACCOUNT_DELETE_UNAVAILABLE

/**
 * Why `revealSecret` refused: the rate limit (30 a minute: the service's `RATE_LIMITED`, or a 429 of the edge), a secret that is gone, or
 * anything else, which says nothing more.
 */
export const revealFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return REVEAL_RATE_LIMITED
  if (codeOf(error) === ERROR_CODE.passwordRequired) return REVEAL_PASSWORD_REQUIRED

  return codeOf(error) === ERROR_CODE.notFound ? REVEAL_GONE : REVEAL_UNAVAILABLE
}
