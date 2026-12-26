import { CombinedError } from '@urql/core'
import { describe, expect, it } from 'vitest'

import {
  changePasswordFailure,
  confirmPasswordFailure,
  CURRENT_PASSWORD_WRONG,
  EMAIL_CHANGE_UNAVAILABLE,
  emailChangeFailure,
  emailChangeRequested,
  MAIL_NOT_CONFIGURED,
  MAIL_NOT_SENT,
  NEW_EMAIL_REFUSED,
  PASSWORD_CHANGE_UNAVAILABLE,
  PASSWORD_CONFIRM_UNAVAILABLE,
  PASSWORD_CONFIRM_WRONG,
  PASSWORD_POLICY_REFUSED,
  passwordChanged
} from '@/auth/accountMessages'
import { TOO_MANY_ATTEMPTS } from '@/auth/signInMessages'

import { codedError, graphQLError } from '../helpers/graphql'

/** What the resource service puts on the wire: a code and the one fixed message the code owns, in a 200. */
const coded = (code: string, message: string) => new CombinedError({ graphQLErrors: [codedError(code, message) as never] })

const refused = (status: number) =>
  new CombinedError({ graphQLErrors: [graphQLError('Refused', undefined, status) as never], response: { status } })

const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the sentences of the settings forms', () => {
  it('says them in the words of this file', () => {
    expect(CURRENT_PASSWORD_WRONG).toBe('The current password is not correct. Type it again.')
    expect(PASSWORD_POLICY_REFUSED).toBe('The new password does not meet the password policy. Choose a stronger one.')
    expect(PASSWORD_CHANGE_UNAVAILABLE).toBe('Could not change the password. Try again in a moment.')
    expect(NEW_EMAIL_REFUSED).toBe('Enter a valid email address that is not your current one.')
    expect(MAIL_NOT_CONFIGURED).toBe('Email is not configured on this server. Ask whoever runs it to set it up.')
    expect(MAIL_NOT_SENT).toBe('The confirmation email could not be sent. Try again later.')
    expect(EMAIL_CHANGE_UNAVAILABLE).toBe('Could not start the email change. Try again in a moment.')
  })
})

describe('confirmPasswordFailure', () => {
  it('has fixed sentences', () => {
    expect(PASSWORD_CONFIRM_WRONG).toBe('That is not your password. Type it again.')
    expect(PASSWORD_CONFIRM_UNAVAILABLE).toBe('Could not check the password. Try again in a moment.')
  })

  it("says the password is wrong for INVALID_PASSWORD, in its own words and not the service's", () => {
    expect(confirmPasswordFailure(coded('INVALID_PASSWORD', 'A message the service may reword.'))).toBe(PASSWORD_CONFIRM_WRONG)
  })

  it('says to wait when the rate limit answers, as a code or as a status', () => {
    expect(confirmPasswordFailure(coded('RATE_LIMITED', 'Too many requests'))).toBe(TOO_MANY_ATTEMPTS)
    expect(confirmPasswordFailure(refused(429))).toBe(TOO_MANY_ATTEMPTS)
  })

  it.each([
    coded('INTERNAL_SERVER_ERROR', 'Internal server error'),
    coded('UNAUTHENTICATED', 'Authentication required'),
    unreachable,
    undefined
  ])('says only that it could not check, for anything else', (error) => {
    expect(confirmPasswordFailure(error)).toBe(PASSWORD_CONFIRM_UNAVAILABLE)
  })
})

describe('changePasswordFailure', () => {
  it.each([
    ['INVALID_PASSWORD', CURRENT_PASSWORD_WRONG],
    ['WEAK_PASSWORD', PASSWORD_POLICY_REFUSED]
  ])("says its own sentence for %s, and not the service's", (code, sentence) => {
    expect(changePasswordFailure(coded(code, 'A message the service may reword.'))).toBe(sentence)
  })

  it('says to wait when the rate limit answers, as a code or as a status', () => {
    expect(changePasswordFailure(coded('RATE_LIMITED', 'Too many requests'))).toBe(TOO_MANY_ATTEMPTS)
    expect(changePasswordFailure(refused(429))).toBe(TOO_MANY_ATTEMPTS)
  })

  // The codes of the other operation say nothing about this one.
  it.each([
    ['a code of the other operation', coded('MAIL_FAILED', 'The email could not be sent')],
    ['a code nobody knows', coded('SOMETHING_ELSE', 'Whatever')],
    ['a server error', coded('INTERNAL_SERVER_ERROR', 'Internal server error')],
    ['a 500', refused(500)],
    ['a transport failure', unreachable],
    ['no error at all', undefined]
  ])('says it could not change the password on %s, and quotes nothing', (_label, error) => {
    expect(changePasswordFailure(error)).toBe(PASSWORD_CHANGE_UNAVAILABLE)
  })
})

describe('passwordChanged', () => {
  it.each([
    [0, 'Password changed. You had no other sessions.'],
    [1, 'Password changed. Your other session has ended.'],
    [2, 'Password changed. Your other 2 sessions have ended.'],
    [13, 'Password changed. Your other 13 sessions have ended.']
  ])('says %i other sessions as a sentence', (ended, sentence) => {
    expect(passwordChanged(ended)).toBe(sentence)
  })
})

describe('emailChangeFailure', () => {
  it.each([
    ['INVALID_PASSWORD', CURRENT_PASSWORD_WRONG],
    ['BAD_USER_INPUT', NEW_EMAIL_REFUSED],
    ['MAIL_UNAVAILABLE', MAIL_NOT_CONFIGURED],
    ['MAIL_FAILED', MAIL_NOT_SENT]
  ])("says its own sentence for %s, and not the service's", (code, sentence) => {
    expect(emailChangeFailure(coded(code, 'A message the service may reword.'))).toBe(sentence)
  })

  it('says to wait when the rate limit answers, as a code or as a status', () => {
    expect(emailChangeFailure(coded('RATE_LIMITED', 'Too many requests'))).toBe(TOO_MANY_ATTEMPTS)
    expect(emailChangeFailure(refused(429))).toBe(TOO_MANY_ATTEMPTS)
  })

  it.each([
    ['a code of the other operation', coded('WEAK_PASSWORD', 'Password does not meet the policy')],
    ['a code nobody knows', coded('SOMETHING_ELSE', 'Whatever')],
    ['a server error', coded('INTERNAL_SERVER_ERROR', 'Internal server error')],
    ['a 500', refused(500)],
    ['a transport failure', unreachable],
    ['no error at all', undefined]
  ])('says it could not start the change on %s, and quotes nothing', (_label, error) => {
    expect(emailChangeFailure(error)).toBe(EMAIL_CHANGE_UNAVAILABLE)
  })
})

describe('emailChangeRequested', () => {
  it('says where to look, for how long, and that nothing has changed yet', () => {
    expect(emailChangeRequested('new@example.test')).toBe(
      'Check new@example.test for a confirmation link. It expires in 24 hours. Your current address stays until you confirm.'
    )
  })
})
