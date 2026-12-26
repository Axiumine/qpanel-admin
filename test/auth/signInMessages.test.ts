import { CombinedError } from '@urql/core'
import { describe, expect, it } from 'vitest'

import {
  ADMIN_EXISTS,
  LOGIN_REFUSED,
  LOGIN_UNAVAILABLE,
  loginFailureMessage,
  SETUP_REFUSED,
  SETUP_TOKEN_REFUSED,
  SETUP_UNAVAILABLE,
  setupFailure,
  TOO_MANY_ATTEMPTS
} from '@/auth/signInMessages'

import { codedError, graphQLError } from '../helpers/graphql'

/** What the public service puts on the wire: a status, a title and a description (koa-utils `throwGraphQLError`). */
const refused = (status: number, title: string, description?: string) =>
  new CombinedError({ graphQLErrors: [graphQLError(title, description, status) as never], response: { status } })

const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('loginFailureMessage', () => {
  it('says one sentence for a refused login', () => {
    expect(loginFailureMessage(refused(401, 'Unauthorized', 'Invalid email or password. Check both and try again.'))).toBe(
      'Invalid email or password. Check both and try again.'
    )
    expect(LOGIN_REFUSED).toBe('Invalid email or password. Check both and try again.')
  })

  // ⚠️ The sentence is this file's. A service that changes its own wording, or starts saying which field was wrong, does
  // not change what the person sees.
  it('does not repeat what the service says', () => {
    const message = loginFailureMessage(refused(401, 'Unauthorized', 'No admin with this email address.'))

    expect(message).toBe(LOGIN_REFUSED)
    expect(message).not.toMatch(/no admin|email address/i)
  })

  it('names neither field alone', () => {
    expect(LOGIN_REFUSED).toMatch(/email/i)
    expect(LOGIN_REFUSED).toMatch(/password/i)
    expect(LOGIN_REFUSED).toMatch(/or/)
  })

  it('says to wait when the service rate limit answers', () => {
    expect(loginFailureMessage(refused(429, 'Too Many Requests', 'Too many attempts. Try again later.'))).toBe(
      'Too many attempts. Try again later.'
    )
    expect(TOO_MANY_ATTEMPTS).toBe('Too many attempts. Try again later.')
  })

  it('says to wait for the rate limit code of the resource service too', () => {
    const error = new CombinedError({ graphQLErrors: [codedError('RATE_LIMITED', 'Too many requests.') as never] })

    expect(loginFailureMessage(error)).toBe(TOO_MANY_ATTEMPTS)
  })

  it.each([
    ['a 500', refused(500, 'Internal Server Error')],
    ['a 400', refused(400, 'Bad Request', 'Variable "$email" of required type "String!" was not provided.')],
    ['a 403', refused(403, 'Forbidden')],
    ['a 498', refused(498, 'Invalid token')],
    ['a transport failure', unreachable],
    ['no error at all', undefined]
  ])('says it could not log in on %s, and quotes nothing', (_label, error) => {
    expect(loginFailureMessage(error)).toBe(LOGIN_UNAVAILABLE)
    expect(LOGIN_UNAVAILABLE).toBe('Could not log in. Try again in a moment.')
  })
})

describe('setupFailure', () => {
  it.each([
    ['a password', 'The password must be at least 12 characters long.'],
    ['an email', 'Enter a valid email address.'],
    ['nothing', undefined]
  ])("says its own sentence for a 400 about %s, never the service's", (_label, description) => {
    expect(setupFailure(refused(400, 'Bad Request', description))).toEqual({ message: SETUP_REFUSED, adminExists: false })
    expect(SETUP_REFUSED).toBe(
      'The account was not created: the email address or the password breaks a rule. Check both and try again.'
    )
  })

  it('says the token is not valid, and nothing more about it', () => {
    expect(setupFailure(refused(403, 'Forbidden', 'Anything the service might add.'))).toEqual({
      message: 'The setup token is not valid. Copy it again from the log of the public authorization service.',
      adminExists: false
    })
    expect(SETUP_TOKEN_REFUSED).toBe(
      'The setup token is not valid. Copy it again from the log of the public authorization service.'
    )
  })

  it('says the account exists, and flags it so the form can point at the login page', () => {
    expect(setupFailure(refused(409, 'Conflict', 'The admin account already exists. Log in instead.'))).toEqual({
      message: 'The admin account already exists. Log in instead.',
      adminExists: true
    })
    expect(ADMIN_EXISTS).toBe('The admin account already exists. Log in instead.')
  })

  it('says to wait when the rate limit answers', () => {
    expect(setupFailure(refused(429, 'Too Many Requests'))).toEqual({ message: TOO_MANY_ATTEMPTS, adminExists: false })
  })

  it.each([
    ['a 500', refused(500, 'Internal Server Error', 'Error reported to Dev Team.')],
    ['a 401', refused(401, 'Unauthorized')],
    ['a transport failure', unreachable],
    ['no error at all', undefined]
  ])('says it could not create the account on %s, and quotes nothing', (_label, error) => {
    expect(setupFailure(error)).toEqual({ message: SETUP_UNAVAILABLE, adminExists: false })
    expect(SETUP_UNAVAILABLE).toBe('Could not create the account. Try again in a moment.')
  })
})
