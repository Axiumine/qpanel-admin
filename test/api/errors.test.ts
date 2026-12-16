import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  codeOf,
  descriptionOf,
  ERROR_CODE,
  HTTP,
  isAuthExpired,
  isRateLimited,
  isRefreshRaceRetry,
  isServerFault,
  isSessionGone,
  messageOf,
  statusOf
} from '@/api/errors'

/** A `CombinedError` shaped the way koa-utils' `throwGraphQLError` puts it on the wire. */
const backendError = (
  title: string,
  { status, description, response, code }: { status?: number; description?: string; response?: unknown; code?: string } = {}
): CombinedError =>
  new CombinedError({
    graphQLErrors: [
      new GraphQLError(title, {
        extensions: {
          ...(status === undefined ? {} : { http: { status } }),
          ...(description === undefined ? {} : { description }),
          ...(code === undefined ? {} : { code })
        }
      })
    ],
    response
  })

/** The resource service's shape: a code and a fixed message, with the real status only outside GraphQL execution. */
const resourceError = (code: string, response?: unknown): CombinedError =>
  new CombinedError({ graphQLErrors: [new GraphQLError('Fixed message', { extensions: { code } })], response })

const OFFLINE = new CombinedError({ networkError: new Error('offline') })

describe('HTTP', () => {
  it('is the status vocabulary of the services, 498 included', () => {
    expect(HTTP).toEqual({
      badRequest: 400,
      unauthorized: 401,
      forbidden: 403,
      preconditionFailed: 412,
      conflict: 409,
      tooManyRequests: 429,
      invalidToken: 498,
      tokenRequired: 499,
      internal: 500
    })
  })
})

// Pinned as literals: these strings are contracts with the services that no compiler checks. A rename on either side
// breaks a branch of the client without a failing build.
describe('ERROR_CODE', () => {
  it('is the exact codes the services raise', () => {
    expect(ERROR_CODE).toEqual({
      unauthenticated: 'UNAUTHENTICATED',
      forbidden: 'FORBIDDEN',
      rateLimited: 'RATE_LIMITED',
      refreshRaceRetry: 'REFRESH_RACE_RETRY',
      invalidPassword: 'INVALID_PASSWORD',
      passwordRequired: 'PASSWORD_REQUIRED',
      weakPassword: 'WEAK_PASSWORD',
      mailUnavailable: 'MAIL_UNAVAILABLE',
      mailFailed: 'MAIL_FAILED',
      badUserInput: 'BAD_USER_INPUT',
      notFound: 'NOT_FOUND',
      conflict: 'CONFLICT'
    })
  })
})

describe('statusOf', () => {
  it('is undefined without an error', () => {
    expect(statusOf(undefined)).toBeUndefined()
  })

  it('prefers the real HTTP status off the response', () => {
    expect(statusOf(backendError('Expired', { status: 400, response: { status: 498 } }))).toBe(498)
  })

  it('falls back to `extensions.http.status` when the response carries no status', () => {
    expect(statusOf(backendError('Expired', { status: 498 }))).toBe(498)
  })

  it('ignores a non-numeric status on the response', () => {
    expect(statusOf(backendError('Expired', { status: 412, response: { status: 'boom' } }))).toBe(412)
  })

  it('ignores a non-numeric status in the extensions', () => {
    expect(
      statusOf(
        new CombinedError({
          graphQLErrors: [new GraphQLError('Broken', { extensions: { http: { status: 'fourhundred' } } })]
        })
      )
    ).toBeUndefined()
  })

  it('is undefined for a transport failure, which never reached the server', () => {
    expect(statusOf(OFFLINE)).toBeUndefined()
  })

  // `response` is typed `any` by urql and is whatever the fetch layer produced. A primitive there must not be read as
  // an object, or the property access throws inside an error handler.
  it('survives a non-object response', () => {
    expect(statusOf(new CombinedError({ networkError: new Error('offline'), response: 'kaputt' }))).toBeUndefined()
  })
})

describe('codeOf', () => {
  it('is undefined without an error', () => {
    expect(codeOf(undefined)).toBeUndefined()
  })

  it('reads `extensions.code` of the first GraphQL error', () => {
    expect(codeOf(resourceError('CONFLICT'))).toBe('CONFLICT')
  })

  it('is undefined when the error carries no code', () => {
    expect(codeOf(backendError('Plain', { status: 400 }))).toBeUndefined()
  })

  it('ignores a code that is not a string', () => {
    expect(
      codeOf(new CombinedError({ graphQLErrors: [new GraphQLError('Broken', { extensions: { code: 409 } })] }))
    ).toBeUndefined()
  })

  it('is undefined for a transport failure with no GraphQL error at all', () => {
    expect(codeOf(OFFLINE)).toBeUndefined()
  })
})

describe('descriptionOf', () => {
  it('is undefined without an error', () => {
    expect(descriptionOf(undefined)).toBeUndefined()
  })

  it('reads the service long form', () => {
    expect(descriptionOf(backendError('Wrong password', { description: 'Current password does not match' }))).toBe(
      'Current password does not match'
    )
  })

  it('is undefined when the service wrote no description', () => {
    expect(descriptionOf(backendError('Wrong password'))).toBeUndefined()
  })

  // An empty description is a description the service did not write; falling through to the title is better than
  // rendering a blank alert box.
  it('treats an empty description as absent', () => {
    expect(descriptionOf(backendError('Wrong password', { description: '' }))).toBeUndefined()
  })

  it('ignores a non-string description', () => {
    expect(
      descriptionOf(new CombinedError({ graphQLErrors: [new GraphQLError('Broken', { extensions: { description: 42 } })] }))
    ).toBeUndefined()
  })

  it('is undefined for a transport failure with no GraphQL error at all', () => {
    expect(descriptionOf(OFFLINE)).toBeUndefined()
  })
})

describe('isAuthExpired', () => {
  it('is true for 498, the one status a refresh can fix', () => {
    expect(isAuthExpired(backendError('Invalid token', { status: 498 }))).toBe(true)
  })

  // A resolver of the resource service that finds the session gone answers a 200 with this code and nothing else.
  it('is true for the resource service code UNAUTHENTICATED, whatever the status', () => {
    expect(isAuthExpired(resourceError('UNAUTHENTICATED'))).toBe(true)
  })

  it('is false for every other status and code', () => {
    expect(isAuthExpired(backendError('Unauthorized', { status: 401 }))).toBe(false)
    expect(isAuthExpired(backendError('Token required', { status: 499 }))).toBe(false)
    expect(isAuthExpired(resourceError('FORBIDDEN'))).toBe(false)
    expect(isAuthExpired(OFFLINE)).toBe(false)
    expect(isAuthExpired(undefined)).toBe(false)
  })
})

describe('isSessionGone', () => {
  it.each([
    ['401 no session', HTTP.unauthorized],
    ['412 account gone', HTTP.preconditionFailed],
    ['499 token missing', HTTP.tokenRequired]
  ])('is true for %s', (_label, status) => {
    expect(isSessionGone(backendError('Fine', { status }))).toBe(true)
  })

  it('is true for the resource service code FORBIDDEN, which is not the 403 of a wrong setup token', () => {
    expect(isSessionGone(resourceError('FORBIDDEN', { status: 403 }))).toBe(true)
  })

  it('is false for a bare 403, which is what the public endpoint answers to a wrong setup token', () => {
    expect(isSessionGone(backendError('Forbidden', { status: HTTP.forbidden }))).toBe(false)
  })

  it('is false for 498, which is recoverable', () => {
    expect(isSessionGone(backendError('Invalid token', { status: 498 }))).toBe(false)
    expect(isSessionGone(resourceError('UNAUTHENTICATED'))).toBe(false)
  })

  it('is false for an ordinary domain failure', () => {
    expect(isSessionGone(backendError('Invalid data', { status: 400 }))).toBe(false)
    expect(isSessionGone(resourceError('BAD_USER_INPUT'))).toBe(false)
  })

  // A network failure must not log the admin out: the session is probably still fine and the wifi is not.
  it('is false when no status could be read', () => {
    expect(isSessionGone(OFFLINE)).toBe(false)
    expect(isSessionGone(undefined)).toBe(false)
  })
})

describe('isRateLimited', () => {
  it('is true for 429, the refresh service rate limit', () => {
    expect(isRateLimited(backendError('Too many requests', { status: 429 }))).toBe(true)
  })

  it('is true for the resource service code RATE_LIMITED', () => {
    expect(isRateLimited(resourceError('RATE_LIMITED'))).toBe(true)
  })

  it('is false for anything else, and for no error', () => {
    expect(isRateLimited(backendError('Conflict', { status: 409 }))).toBe(false)
    expect(isRateLimited(resourceError('CONFLICT'))).toBe(false)
    expect(isRateLimited(OFFLINE)).toBe(false)
    expect(isRateLimited(undefined)).toBe(false)
  })
})

describe('isServerFault', () => {
  it.each([500, 502, 503, 504])('is true for a %d', (status) => {
    expect(isServerFault(backendError('Fault', { status }))).toBe(true)
    expect(isServerFault(backendError('Fault', { response: { status } }))).toBe(true)
  })

  // 498 and 499 are the services' own verdicts on a token, just below the line.
  it.each([200, 401, 429, 498, 499])('is false for a %d', (status) => {
    expect(isServerFault(backendError('No fault', { response: { status } }))).toBe(false)
  })

  it('is false for a transport failure and for no error at all', () => {
    expect(isServerFault(OFFLINE)).toBe(false)
    expect(isServerFault(undefined)).toBe(false)
  })
})

describe('isRefreshRaceRetry', () => {
  it('is true for the code, whatever status rode with it', () => {
    expect(isRefreshRaceRetry(backendError('Conflict', { status: 409, code: 'REFRESH_RACE_RETRY' }))).toBe(true)
    // A proxy that rewrote the status must not be able to turn a retry into a logout.
    expect(isRefreshRaceRetry(backendError('Conflict', { code: 'REFRESH_RACE_RETRY' }))).toBe(true)
  })

  // 409 alone means nothing here: the code is the whole signal, and the service sends it on this one error only.
  it('is false for a 409 that carries no code', () => {
    expect(isRefreshRaceRetry(backendError('Conflict', { status: 409 }))).toBe(false)
  })

  it('is false for any other code', () => {
    expect(isRefreshRaceRetry(backendError('Bad user input', { status: 400, code: 'BAD_USER_INPUT' }))).toBe(false)
  })

  it('is false for a transport failure and for no error at all', () => {
    expect(isRefreshRaceRetry(OFFLINE)).toBe(false)
    expect(isRefreshRaceRetry(undefined)).toBe(false)
  })
})

describe('messageOf', () => {
  it('is empty without an error, so a component can render it unconditionally', () => {
    expect(messageOf(undefined)).toBe('')
  })

  it('prefers the service description', () => {
    expect(messageOf(backendError('Wrong password', { description: 'Current password does not match' }))).toBe(
      'Current password does not match'
    )
  })

  it('falls back to the GraphQL error message', () => {
    expect(messageOf(backendError('Wrong password'))).toBe('Wrong password')
  })

  it('falls back to the generic line when the error carries an empty message', () => {
    expect(messageOf(backendError(''))).toBe('Error while communicating with the server')
  })

  it('falls back to the generic line for a transport failure', () => {
    expect(messageOf(OFFLINE)).toBe('Error while communicating with the server')
  })
})
