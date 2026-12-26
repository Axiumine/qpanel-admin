import type { CombinedError } from '@urql/core'

import { HTTP, isRateLimited, statusOf } from '@/api/errors'

/**
 * What the sign-in forms say when the service refuses them.
 *
 * The words are this file's, not the service's: a service message is a string somebody can change on the other side of
 * a release, and these are shown to a person who has just typed a password. The one exception is the setup form's 400,
 * which is the password policy sentence the service owns (see `setupFailure`).
 */
export const LOGIN_REFUSED = 'Invalid email or password. Check both and try again.'
export const TOO_MANY_ATTEMPTS = 'Too many attempts. Try again later.'
export const LOGIN_UNAVAILABLE = 'Could not log in. Try again in a moment.'
export const SETUP_TOKEN_REFUSED =
  'The setup token is not valid. Copy it again from the log of the public authorization service.'
export const ADMIN_EXISTS = 'The admin account already exists. Log in instead.'
export const SETUP_REFUSED =
  'The account was not created: the email address or the password breaks a rule. Check both and try again.'
export const SETUP_UNAVAILABLE = 'Could not create the account. Try again in a moment.'
/** On the login page after a sign-out the server did not confirm (`useSignOut`). */
export const SIGN_OUT_UNCONFIRMED =
  'The server did not confirm the sign-out, so a session may still be open. Log in and use "Sign out everywhere" to end every session.'

/**
 * ⚠️ **One sentence for every refused login.** The service answers 401 for an unknown email and for a wrong password
 * alike, and this says the same thing for both: it never names a field, and it never says which half was wrong.
 * Anything that is not a refusal or a rate limit (a transport failure, a 500) is "could not", which is true whatever the
 * cause was.
 */
export const loginFailureMessage = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS

  return statusOf(error) === HTTP.unauthorized ? LOGIN_REFUSED : LOGIN_UNAVAILABLE
}

export interface SetupFailure {
  readonly message: string
  /** The service says the account is there: the form has nothing left to do, and the login page does. */
  readonly adminExists: boolean
}

/**
 * The setup service answers in the order it checks: 429 (its rate limit), 409 (the admin is already there), 403 (the
 * setup token is wrong), 400 (the email or the password breaks a rule). The service's own words are never passed on: the
 * form checks the same rules first, so a 400 is rare, and the sentence here says what to check. The 403 is deliberately all
 * the service says about a wrong token, and so it is here.
 */
export const setupFailure = (error: CombinedError | undefined): SetupFailure => {
  if (isRateLimited(error)) return { message: TOO_MANY_ATTEMPTS, adminExists: false }

  switch (statusOf(error)) {
    case HTTP.conflict:
      return { message: ADMIN_EXISTS, adminExists: true }
    case HTTP.forbidden:
      return { message: SETUP_TOKEN_REFUSED, adminExists: false }
    case HTTP.badRequest:
      return { message: SETUP_REFUSED, adminExists: false }
    default:
      return { message: SETUP_UNAVAILABLE, adminExists: false }
  }
}
