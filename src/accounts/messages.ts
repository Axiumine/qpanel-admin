import { MASK } from '@axiumine/qpanel-common/connection/types'
import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE, isRateLimited } from '@/api/errors'
import { INSTANCE_GONE } from '@/instances/messages'
import type { EngineWords } from '@/instances/words'
import { capitalised, PLAIN_WORDS } from '@/instances/words'

/**
 * What the account panel says when the service refuses, in this file's words and not the service's: one fixed sentence per code, never
 * the service's text and never a name or a value. ⚠️ Nothing here may name the value of a password, a secret id or a username.
 */
export const ACCOUNT_GONE = 'This account no longer exists. Reload the page.'
export const ACCOUNT_REFUSED = 'The account was not saved: a value was refused. Check the fields and save again.'
export const ACCOUNT_SAVE_UNAVAILABLE = 'Could not save the account. Try again in a moment.'
export const ACCOUNT_DELETE_UNAVAILABLE = 'Could not delete the account. Try again in a moment.'

export const REVEAL_RATE_LIMITED = 'Too many reveals. Wait a minute.'
export const REVEAL_PASSWORD_REQUIRED = 'Type your password to show a stored one.'
export const COPIED = 'Copied.'
export const COPY_UNAVAILABLE = 'Could not copy. Select the text and copy it yourself.'
export const COPYING = 'Copying…'

/** The sentences about a stored secret, in an engine's words (`ENGINE_WORDS`): a password, or Qdrant's API key. */
export const secretSentences = ({ secret }: EngineWords) => ({
  gone: `This ${secret} is no longer stored. Reload the page.`,
  unavailable: `Could not reveal the ${secret}. Try again in a moment.`,
  copied: `${capitalised(secret)} copied.`,
  none: `No ${secret} stored`,
  copiedWithout: `Copied. No ${secret} is saved: replace ${MASK} with it.`
})

const PASSWORD_SENTENCES = secretSentences(PLAIN_WORDS)

export const REVEAL_GONE = PASSWORD_SENTENCES.gone
export const REVEAL_UNAVAILABLE = PASSWORD_SENTENCES.unavailable
export const PASSWORD_COPIED = PASSWORD_SENTENCES.copied
export const NO_PASSWORD_STORED = PASSWORD_SENTENCES.none
export const COPIED_WITHOUT_PASSWORD = PASSWORD_SENTENCES.copiedWithout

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
 * anything else, which says nothing more. In the words of what the secret is.
 */
export const revealFailureFor = (words: EngineWords) => {
  const sentences = secretSentences(words)

  return (error: CombinedError | undefined): string => {
    if (isRateLimited(error)) return REVEAL_RATE_LIMITED
    if (codeOf(error) === ERROR_CODE.passwordRequired) return REVEAL_PASSWORD_REQUIRED

    return codeOf(error) === ERROR_CODE.notFound ? sentences.gone : sentences.unavailable
  }
}

/** The same for a password. */
export const revealFailure = revealFailureFor(PLAIN_WORDS)
