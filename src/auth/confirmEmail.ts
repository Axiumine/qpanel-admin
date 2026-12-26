import type { CombinedError } from '@urql/core'

import { HTTP, isRateLimited, statusOf } from '@/api/errors'
import { TOO_MANY_ATTEMPTS } from '@/auth/signInMessages'

/** Where the link mailed to the new address of an email change lands, with `?token=` after it. */
export const CONFIRM_EMAIL_PATH = '/confirm-email'

/**
 * What the confirmation page says, in this file's words and not the service's.
 *
 * The service answers every token that does not confirm (unknown, used, expired, empty) with one 400 and one sentence,
 * so that nothing tells a guesser which half was wrong. The page says the same thing in its own text, for the same
 * reason the login form does (`signInMessages.ts`): a service string is something a release on the other side can
 * change, and this one is shown to a person holding a credential.
 */
export const LINK_INVALID = 'This link is invalid or has expired. Ask for a new one in Settings.'
export const CONFIRM_UNAVAILABLE = 'Could not confirm the new email address. Try again in a moment.'
export const EMAIL_CHANGED = 'Your email address has changed. Sign in with the new address.'

export interface ConfirmFailure {
  readonly message: string
  /** The link can never work: asking again would be refused the same way, so the page stops offering to. */
  readonly linkDead: boolean
}

/**
 * The service answers 429 (the rate limit, twenty an hour per address) or 400 (the token confirms nothing). Everything
 * else, a transport failure and a 500 included, is "could not", which is true whatever the cause was and says to try
 * again: the token has not been spent, because the service deletes it last.
 */
export const confirmEmailFailure = (error: CombinedError | undefined): ConfirmFailure => {
  if (isRateLimited(error)) return { message: TOO_MANY_ATTEMPTS, linkDead: false }

  return statusOf(error) === HTTP.badRequest
    ? { message: LINK_INVALID, linkDead: true }
    : { message: CONFIRM_UNAVAILABLE, linkDead: false }
}
