import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE, isRateLimited } from '@/api/errors'
import { TOO_MANY_ATTEMPTS } from '@/auth/signInMessages'

/**
 * What the settings forms say, in this file's words and not the service's.
 *
 * The resource service answers an error as a code and one fixed message, and a message is something a release on the other side
 * can change. Each code here has a sentence the SPA owns, written for the person who has just typed a password. None of them
 * quotes the service, an address, a password or a count the service did not send.
 */
export const CURRENT_PASSWORD_WRONG = 'The current password is not correct. Type it again.'
export const PASSWORD_POLICY_REFUSED = 'The new password does not meet the password policy. Choose a stronger one.'
export const PASSWORD_CHANGE_UNAVAILABLE = 'Could not change the password. Try again in a moment.'
export const NEW_EMAIL_REFUSED = 'Enter a valid email address that is not your current one.'
export const MAIL_NOT_CONFIGURED = 'Email is not configured on this server. Ask whoever runs it to set it up.'
export const MAIL_NOT_SENT = 'The confirmation email could not be sent. Try again later.'
export const EMAIL_CHANGE_UNAVAILABLE = 'Could not start the email change. Try again in a moment.'
export const PASSWORD_CONFIRM_WRONG = 'That is not your password. Type it again.'
export const PASSWORD_CONFIRM_UNAVAILABLE = 'Could not check the password. Try again in a moment.'

/**
 * Why `changePassword` refused. The rate limit first, as everywhere: it can answer as a 429 from the edge and as a code from the
 * service. `WEAK_PASSWORD` is the policy the form already checked, so it reaches here only for what the form cannot know (the
 * name part of the email, while `me` has not answered) and says the policy in general.
 */
export const changePasswordFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS

  switch (codeOf(error)) {
    case ERROR_CODE.invalidPassword:
      return CURRENT_PASSWORD_WRONG
    case ERROR_CODE.weakPassword:
      return PASSWORD_POLICY_REFUSED
    default:
      return PASSWORD_CHANGE_UNAVAILABLE
  }
}

/** Why `confirmPassword`, the password typed again for a reveal, refused. */
export const confirmPasswordFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS

  return codeOf(error) === ERROR_CODE.invalidPassword ? PASSWORD_CONFIRM_WRONG : PASSWORD_CONFIRM_UNAVAILABLE
}

/**
 * What a change that worked says. The other sessions are counted because that is what the admin wants to know: whether a device
 * they forgot about is now signed out.
 */
export const passwordChanged = (endedSessions: number): string => {
  if (endedSessions === 0) return 'Password changed. You had no other sessions.'
  if (endedSessions === 1) return 'Password changed. Your other session has ended.'

  return `Password changed. Your other ${String(endedSessions)} sessions have ended.`
}

/** Why `requestEmailChange` refused. `BAD_USER_INPUT` is an address that is not one, or the one the admin already has. */
export const emailChangeFailure = (error: CombinedError | undefined): string => {
  if (isRateLimited(error)) return TOO_MANY_ATTEMPTS

  switch (codeOf(error)) {
    case ERROR_CODE.invalidPassword:
      return CURRENT_PASSWORD_WRONG
    case ERROR_CODE.badUserInput:
      return NEW_EMAIL_REFUSED
    case ERROR_CODE.mailUnavailable:
      return MAIL_NOT_CONFIGURED
    case ERROR_CODE.mailFailed:
      return MAIL_NOT_SENT
    default:
      return EMAIL_CHANGE_UNAVAILABLE
  }
}

/** What a request that worked says: where to look, for how long, and that nothing has changed yet. */
export const emailChangeRequested = (newEmail: string): string =>
  `Check ${newEmail} for a confirmation link. It expires in 24 hours. Your current address stays until you confirm.`
