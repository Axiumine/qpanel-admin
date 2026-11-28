import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import { CLIENT_GONE } from '@/clients/messages'
import { clientStatsLoadFailure, NO_SUCH_ENGINE, STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })

describe('the statistics sentences', () => {
  it('are fixed text', () => {
    expect(STATS_LOAD_UNAVAILABLE).toBe('Could not load the statistics. Try again in a moment.')
    expect(NO_SUCH_ENGINE).toBe('There is no such engine.')
  })

  it('say a client is gone when the service does not find it', () => {
    expect(clientStatsLoadFailure(coded('NOT_FOUND'))).toBe(CLIENT_GONE)
  })

  it.each([
    ['another refusal', coded('INTERNAL')],
    ['a service that cannot be reached', new CombinedError({ networkError: new Error('offline') })],
    ['no error at all', undefined]
  ])('say the figures could not be loaded after %s', (_label, error) => {
    expect(clientStatsLoadFailure(error)).toBe(STATS_LOAD_UNAVAILABLE)
  })
})
