import { CombinedError } from '@urql/core'
import fc from 'fast-check'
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

const statuses = fc.oneof(fc.constantFrom(...Object.values(HTTP)), fc.integer({ min: 100, max: 599 }))
const codes = fc.constantFrom(...Object.values(ERROR_CODE), 'SOMETHING_ELSE')

/** What a service, a proxy or an attacker could put in `extensions`: the right keys with the right or any kind of value. */
const extensions = fc.record(
  {
    code: fc.oneof(codes, fc.anything()),
    description: fc.oneof(fc.string(), fc.anything()),
    http: fc.oneof(fc.record({ status: fc.oneof(statuses, fc.anything()) }), fc.anything())
  },
  { requiredKeys: [] }
)

const errors = fc
  .record({
    graphQLErrors: fc.array(fc.record({ message: fc.string(), extensions }), { maxLength: 3 }),
    response: fc.option(fc.record({ status: fc.oneof(statuses, fc.string(), fc.constant(undefined)) }), { nil: undefined })
  })
  .map(({ graphQLErrors, response }) => ({
    graphQLErrors,
    response,
    error: new CombinedError({
      graphQLErrors: graphQLErrors.map((entry) => new GraphQLError(entry.message, { extensions: entry.extensions })),
      response,
      ...(graphQLErrors.length === 0 ? { networkError: new Error('offline') } : {})
    })
  }))

describe('reading a service error', () => {
  it('never throws, and answers values of the documented types for any payload', () => {
    fc.assert(
      fc.property(errors, ({ error }) => {
        expect(['number', 'undefined']).toContain(typeof statusOf(error))
        expect(['string', 'undefined']).toContain(typeof codeOf(error))
        expect(['string', 'undefined']).toContain(typeof descriptionOf(error))
        expect(descriptionOf(error)).not.toBe('')

        for (const is of [isAuthExpired, isRateLimited, isRefreshRaceRetry, isServerFault, isSessionGone]) {
          expect(typeof is(error)).toBe('boolean')
        }
      })
    )
  })

  it('says a sentence of the first error, or the one generic line, and nothing of the rest of the payload', () => {
    fc.assert(
      fc.property(errors, ({ error, graphQLErrors }) => {
        const first = graphQLErrors[0]
        const said = messageOf(error)

        expect(said).not.toBe('')
        expect([first?.extensions.description, first?.message, 'Error while communicating with the server']).toContain(said)
      })
    )
  })

  it('lets a real response status win over what the body says', () => {
    fc.assert(
      fc.property(errors, statuses, ({ error }, status) => {
        error.response = { status }

        expect(statusOf(error)).toBe(status)
        expect(isServerFault(error)).toBe(status >= HTTP.internal)
      })
    )
  })

  it('never ends a session for a rate limit, a server fault or a wrong setup token with no code', () => {
    fc.assert(
      fc.property(fc.constantFrom(HTTP.forbidden, HTTP.tooManyRequests, 500, 502, 503, 504), fc.string(), (status, message) => {
        const error = new CombinedError({ graphQLErrors: [new GraphQLError(message)], response: { status } })

        expect(isSessionGone(error)).toBe(false)
        expect(isAuthExpired(error)).toBe(false)
      })
    )
  })
})
