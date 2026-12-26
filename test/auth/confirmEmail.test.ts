import { CombinedError } from '@urql/core'
import { describe, expect, it } from 'vitest'

import { CONFIRM_EMAIL_PATH, CONFIRM_UNAVAILABLE, confirmEmailFailure, EMAIL_CHANGED, LINK_INVALID } from '@/auth/confirmEmail'
import { TOO_MANY_ATTEMPTS } from '@/auth/signInMessages'

import { codedError, graphQLError } from '../helpers/graphql'

/** What the public service puts on the wire: a status, a title and a description (koa-utils `throwGraphQLError`). */
const refused = (status: number, title: string, description?: string) =>
  new CombinedError({ graphQLErrors: [graphQLError(title, description, status) as never], response: { status } })

const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the words of the confirmation page', () => {
  it('has the path the mailed link points at', () => {
    expect(CONFIRM_EMAIL_PATH).toBe('/confirm-email')
  })

  it('says its three sentences', () => {
    expect(LINK_INVALID).toBe('This link is invalid or has expired. Ask for a new one in Settings.')
    expect(CONFIRM_UNAVAILABLE).toBe('Could not confirm the new email address. Try again in a moment.')
    expect(EMAIL_CHANGED).toBe('Your email address has changed. Sign in with the new address.')
  })
})

describe('confirmEmailFailure', () => {
  it('says the link is dead, and will stay dead, when the service refuses the token', () => {
    expect(
      confirmEmailFailure(refused(400, 'Bad Request', 'This link is invalid or has expired. Ask for a new one in Settings.'))
    ).toEqual({
      message: 'This link is invalid or has expired. Ask for a new one in Settings.',
      linkDead: true
    })
  })

  // ⚠️ The sentence is this file's. A service that changes its own wording, or starts saying why a token was refused
  // (unknown, used, expired), does not change what the person sees.
  it('does not repeat what the service says', () => {
    const failure = confirmEmailFailure(refused(400, 'Bad Request', 'This token was used on 2026-11-28.'))

    expect(failure.message).toBe(LINK_INVALID)
    expect(failure.message).not.toMatch(/used|2026/)
  })

  it('says to wait, and keeps the link alive, when the rate limit answers', () => {
    expect(confirmEmailFailure(refused(429, 'Too Many Requests', 'Too many attempts. Try again later.'))).toEqual({
      message: TOO_MANY_ATTEMPTS,
      linkDead: false
    })
  })

  it('says to wait for the rate limit code of the resource service too', () => {
    const error = new CombinedError({ graphQLErrors: [codedError('RATE_LIMITED', 'Too many requests.') as never] })

    expect(confirmEmailFailure(error)).toEqual({ message: TOO_MANY_ATTEMPTS, linkDead: false })
  })

  // Only a 400 says the token confirms nothing. A refusal of any other kind says nothing about the link, which the
  // service has not spent, so the page offers to try again and quotes nothing.
  it.each([
    ['a 500', refused(500, 'Internal Server Error', 'Redis timed out.')],
    ['a 401', refused(401, 'Unauthorized')],
    ['a 403', refused(403, 'Forbidden')],
    ['a 412', refused(412, 'Precondition Failed')],
    ['a 498', refused(498, 'Invalid token')],
    ['a transport failure', unreachable],
    ['no error at all', undefined]
  ])('says it could not confirm on %s, and the link stays alive', (_label, error) => {
    expect(confirmEmailFailure(error)).toEqual({ message: CONFIRM_UNAVAILABLE, linkDead: false })
  })
})
