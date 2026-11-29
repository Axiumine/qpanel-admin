import type { RefreshMutation } from '@gql/adminAuthorization/graphql'
import type { OperationResult } from '@urql/core'
import { CombinedError } from '@urql/core'
import { describe, expect, it, vi } from 'vitest'

import { REFRESH_RACE_BACKOFF_MS, refreshAccessToken } from '@/api/refreshAccessToken'
import type { RefreshBreaker } from '@/api/refreshBreaker'
import { createTabLink } from '@/api/tabLink'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/api/tokenStore'

import { codedError, graphQLError } from '../helpers/graphql'
import { fakeChannels, fakeLocks, sharedToken } from '../helpers/tabs'

type Reply = Partial<Pick<OperationResult<RefreshMutation>, 'data' | 'error'>>

/** A result as `fetchExchange` would hand it over: only `data` and `error` are read. */
const result = (reply: Reply) => reply as OperationResult<RefreshMutation>

const minted = (accessToken: string, status = true) => result({ data: { refresh: { status, accessToken } } })

const refused = (status: number, ...errors: Parameters<typeof graphQLError>[]) =>
  result({
    error: new CombinedError({
      graphQLErrors: errors.map((args) => graphQLError(...args) as never),
      response: { status }
    })
  })

const raceLost = refused(409, ['Conflict', 'Refresh in progress, retry.', 409, 'REFRESH_RACE_RETRY'])

/** What urql makes of a gateway's own error page: a response with a status, and a body that is no GraphQL answer. */
const gatewayError = (status: number) =>
  result({ error: new CombinedError({ networkError: new Error('Bad Gateway'), response: { status } }) })

/** A transport failure: urql builds a `CombinedError` with no response and no GraphQL errors. */
const unreachable = () => result({ error: new CombinedError({ networkError: new Error('offline') }) })

/** The replies in order, then the last one repeating, like a service that keeps answering the same thing. */
const sends = (...replies: OperationResult<RefreshMutation>[]) => {
  const queue = [...replies]
  return vi.fn(() =>
    Promise.resolve(
      queue.length > 1 ? (queue.shift() as OperationResult<RefreshMutation>) : (queue[0] as OperationResult<RefreshMutation>)
    )
  )
}

/** A pause that is over at once, and remembers how long each one was asked to be. */
const noWait = () => vi.fn((_milliseconds: number) => Promise.resolve())

const breaker = (open = false) => {
  const spy = { isOpen: vi.fn(() => open), recordFailure: vi.fn(), reset: vi.fn() } satisfies RefreshBreaker
  return spy
}

describe('refreshAccessToken', () => {
  // The three pauses together stay well inside the service's ten second grace window: past it, a retry that still held
  // the consumed cookie would be taken for a replay and end the login.
  it('pauses a quarter of a second, one second and three seconds between the sends of a lost race', () => {
    expect(REFRESH_RACE_BACKOFF_MS).toEqual([250, 1_000, 3_000])
  })

  describe('when the service mints a token', () => {
    it('stores it, clears the breaker and says so', async () => {
      const b = breaker()

      await expect(refreshAccessToken(sends(minted('tok-9')), b)).resolves.toBe('refreshed')

      expect(getAccessToken()).toBe('tok-9')
      expect(b.reset).toHaveBeenCalledTimes(1)
      expect(b.recordFailure).not.toHaveBeenCalled()
    })

    it('sends exactly once', async () => {
      const send = sends(minted('tok-9'))

      await refreshAccessToken(send, breaker())

      expect(send).toHaveBeenCalledTimes(1)
    })
  })

  describe('when the breaker is open', () => {
    it('defers without sending anything, and leaves the token alone', async () => {
      setAccessToken('tok-old')
      const send = sends(minted('tok-9'))
      const b = breaker(true)

      await expect(refreshAccessToken(send, b)).resolves.toBe('deferred')

      expect(send).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-old')
      expect(b.recordFailure).not.toHaveBeenCalled()
    })
  })

  describe('when the answer says nothing about the session', () => {
    it('defers on a transport failure and opens the cooldown once', async () => {
      const b = breaker()
      const send = sends(unreachable())

      await expect(refreshAccessToken(send, b)).resolves.toBe('deferred')

      expect(b.recordFailure).toHaveBeenCalledTimes(1)
      expect(b.reset).not.toHaveBeenCalled()
      expect(send).toHaveBeenCalledTimes(1)
      expect(getAccessToken()).toBeNull()
    })

    // A server or gateway fault (a deploy restarting the service, PostgreSQL or Redis down, nginx without an upstream)
    // never judged the cookie, so the session stands.
    it.each([
      ['a 500', refused(500, ['Internal Server Error', undefined, 500])],
      ['a 502 from the gateway', gatewayError(502)],
      ['a 503 from the gateway', gatewayError(503)],
      ['a 504 from the gateway', gatewayError(504)]
    ])('defers on %s, sent once, and opens the cooldown', async (_label, reply) => {
      setAccessToken('tok-old')
      const b = breaker()
      const send = sends(reply)

      await expect(refreshAccessToken(send, b)).resolves.toBe('deferred')

      expect(send).toHaveBeenCalledTimes(1)
      expect(b.recordFailure).toHaveBeenCalledTimes(1)
      expect(b.reset).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-old')
    })

    it('defers on the refresh service rate limit', async () => {
      const b = breaker()

      await expect(refreshAccessToken(sends(refused(429, ['Too Many Requests', undefined, 429])), b)).resolves.toBe('deferred')

      expect(b.recordFailure).toHaveBeenCalledTimes(1)
    })

    it('defers on the resource service rate limit code, with a 200 beside it', async () => {
      const b = breaker()
      const limited = result({
        error: new CombinedError({
          graphQLErrors: [codedError('RATE_LIMITED', 'Too many requests.') as never],
          response: { status: 200 }
        })
      })

      await expect(refreshAccessToken(sends(limited), b)).resolves.toBe('deferred')
    })
  })

  describe('when the service refuses', () => {
    it.each([
      ['a 401', refused(401, ['Unauthorized', undefined, 401])],
      ['a 498', refused(498, ['Invalid token', undefined, 498])],
      ['a 499', refused(499, ['Token required', undefined, 499])],
      ['a 412', refused(412, ['Precondition Failed', undefined, 412])]
    ])('is final on %s, sent once, and opens no cooldown', async (_label, reply) => {
      const b = breaker()
      const send = sends(reply)

      await expect(refreshAccessToken(send, b)).resolves.toBe('refused')

      expect(send).toHaveBeenCalledTimes(1)
      expect(b.recordFailure).not.toHaveBeenCalled()
      expect(b.reset).not.toHaveBeenCalled()
      expect(getAccessToken()).toBeNull()
    })

    it('is final on a status false, even with a token beside it', async () => {
      const send = sends(minted('tok-9', false))

      await expect(refreshAccessToken(send, breaker())).resolves.toBe('refused')

      expect(getAccessToken()).toBeNull()
      expect(send).toHaveBeenCalledTimes(1)
    })

    it('is final on an empty token', async () => {
      await expect(refreshAccessToken(sends(minted('')), breaker())).resolves.toBe('refused')

      expect(getAccessToken()).toBeNull()
    })

    it('is final on an answer with neither data nor error', async () => {
      await expect(refreshAccessToken(sends(result({})), breaker())).resolves.toBe('refused')
    })
  })

  describe('when the race is lost', () => {
    it('pauses, sends again and mints the token the second time', async () => {
      const b = breaker()
      const wait = noWait()
      const send = sends(raceLost, minted('tok-2'))

      await expect(refreshAccessToken(send, b, { wait })).resolves.toBe('refreshed')

      expect(send).toHaveBeenCalledTimes(2)
      expect(wait.mock.calls).toEqual([[250]])
      expect(getAccessToken()).toBe('tok-2')
      expect(b.recordFailure).not.toHaveBeenCalled()
    })

    // The winner has not answered yet when the loser is told to retry: a retry sent at once presents the same cookie.
    it('does not send again before the pause is over', async () => {
      let endPause = () => {}
      const wait = vi.fn(() => new Promise<void>((resolve) => (endPause = resolve)))
      const send = sends(raceLost, minted('tok-2'))

      const outcome = refreshAccessToken(send, breaker(), { wait })
      await vi.waitFor(() => {
        expect(wait).toHaveBeenCalledTimes(1)
      })
      expect(send).toHaveBeenCalledTimes(1)

      endPause()

      await expect(outcome).resolves.toBe('refreshed')
      expect(send).toHaveBeenCalledTimes(2)
    })

    it('waits longer each time it loses again', async () => {
      const wait = noWait()
      const send = sends(raceLost, raceLost, raceLost, minted('tok-4'))

      await expect(refreshAccessToken(send, breaker(), { wait })).resolves.toBe('refreshed')

      expect(send).toHaveBeenCalledTimes(4)
      expect(wait.mock.calls).toEqual([[250], [1_000], [3_000]])
      expect(getAccessToken()).toBe('tok-4')
    })

    // A race lost for good says nothing about the session: a rotation that never completed leaves the claim held, and the
    // cookie is still the live one once the claim expires.
    it('stops after the fourth loss: four sends, the session is kept and the cooldown opens', async () => {
      setAccessToken('tok-old')
      const b = breaker()
      const wait = noWait()
      const send = sends(raceLost)

      await expect(refreshAccessToken(send, b, { wait })).resolves.toBe('deferred')

      expect(send).toHaveBeenCalledTimes(4)
      expect(wait).toHaveBeenCalledTimes(3)
      expect(b.recordFailure).toHaveBeenCalledTimes(1)
      expect(b.reset).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-old')
    })

    it('pauses with a real timer when it is given none', async () => {
      vi.useFakeTimers()
      const send = sends(raceLost, minted('tok-2'))

      const outcome = refreshAccessToken(send, breaker())
      await vi.advanceTimersByTimeAsync(249)
      expect(send).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(1)

      await expect(outcome).resolves.toBe('refreshed')
      expect(send).toHaveBeenCalledTimes(2)
      vi.useRealTimers()
    })

    it('retries on the code alone, even when a proxy rewrote the status beside it', async () => {
      // The client branches on the code and not on the status: a proxy that rewrites the status must not turn a retry
      // into a logout.
      const rewritten = refused(502, ['Conflict', 'Refresh in progress, retry.', 502, 'REFRESH_RACE_RETRY'])
      const send = sends(rewritten, minted('tok-2'))

      await expect(refreshAccessToken(send, breaker(), { wait: noWait() })).resolves.toBe('refreshed')

      expect(send).toHaveBeenCalledTimes(2)
    })

    it('ends the session on a refusal that follows a lost race', async () => {
      const send = sends(raceLost, refused(498, ['Invalid token', undefined, 498]))

      await expect(refreshAccessToken(send, breaker(), { wait: noWait() })).resolves.toBe('refused')

      expect(send).toHaveBeenCalledTimes(2)
    })
  })

  it('goes on to a transport failure that follows a lost race, and defers', async () => {
    const b = breaker()
    const send = sends(raceLost, unreachable())

    await expect(refreshAccessToken(send, b, { wait: noWait() })).resolves.toBe('deferred')

    expect(send).toHaveBeenCalledTimes(2)
    expect(b.recordFailure).toHaveBeenCalledTimes(1)
  })
})

describe('refreshAccessToken among the tabs of a browser', () => {
  /** This tab, with the end of the channel a sibling speaks through. */
  const tab = () => {
    const end = fakeChannels()()
    return { end, tabs: createTabLink({ channel: end }) }
  }

  /** A lock a sibling holds until `release` is called. */
  const busyLock = () => {
    const { locks } = fakeLocks()
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    void locks.request('qpanel:refresh', () => held)
    return { locks, release }
  }

  it('sends the refresh while it holds the lock', async () => {
    const { locks, release } = busyLock()
    const send = sends(minted('tok-2'))

    const outcome = refreshAccessToken(send, breaker(), { tabs: createTabLink({ locks }) })
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(send).not.toHaveBeenCalled()

    release()

    await expect(outcome).resolves.toBe('refreshed')
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('tells the sibling tabs the token it minted', async () => {
    const { end, tabs } = tab()

    await refreshAccessToken(sends(minted('tok-2')), breaker(), { tabs })

    expect(end.sent).toEqual([sharedToken('tok-2')])
  })

  it.each([
    ['a refusal', refused(401, ['Unauthorized', undefined, 401])],
    ['a transport failure', unreachable()],
    ['a status false', minted('tok-9', false)]
  ])('tells them nothing after %s', async (_label, reply) => {
    const { end, tabs } = tab()

    await refreshAccessToken(sends(reply), breaker(), { tabs })

    expect(end.sent).toEqual([])
  })

  it('takes the token a sibling sent while it waited its turn, and sends nothing', async () => {
    const { locks, release } = busyLock()
    const end = fakeChannels()()
    const send = sends(minted('tok-never'))
    const b = breaker()

    const outcome = refreshAccessToken(send, b, { tabs: createTabLink({ locks, channel: end }) })
    end.deliver(sharedToken('tok-2'))
    release()

    await expect(outcome).resolves.toBe('refreshed')
    expect(send).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-2')
    expect(b.reset).toHaveBeenCalledTimes(1)
  })

  // A signed-in tab puts a sibling's token in its store as it arrives: nothing is left to rotate, and nothing to queue for.
  it.each([
    ['the breaker is closed', false],
    ['the breaker is open', true]
  ])('answers at once when the store holds another token than the refused one, and %s', async (_label, open) => {
    const { locks } = busyLock()
    setAccessToken('tok-2')
    const send = sends(minted('tok-never'))

    await expect(refreshAccessToken(send, breaker(open), { tabs: createTabLink({ locks }), refused: 'tok-1' })).resolves.toBe(
      'refreshed'
    )

    expect(send).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-2')
  })

  it('rotates when the token in the store is the refused one', async () => {
    setAccessToken('tok-1')

    await refreshAccessToken(sends(minted('tok-2')), breaker(), { refused: 'tok-1' })

    expect(getAccessToken()).toBe('tok-2')
  })

  it('rotates when the store holds nothing, whatever token was refused', async () => {
    const send = sends(minted('tok-2'))

    await expect(refreshAccessToken(send, breaker(), { refused: 'tok-1' })).resolves.toBe('refreshed')

    expect(send).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBe('tok-2')
  })

  it('rotates a held token when the caller names none', async () => {
    setAccessToken('tok-1')
    const send = sends(minted('tok-2'))

    await refreshAccessToken(send, breaker())

    expect(send).toHaveBeenCalledTimes(1)
  })

  it('takes a held token when the caller had none', async () => {
    setAccessToken('tok-2')
    const send = sends(minted('tok-never'))

    await expect(refreshAccessToken(send, breaker(), { refused: null })).resolves.toBe('refreshed')

    expect(send).not.toHaveBeenCalled()
  })

  it('takes the token that arrives while it pauses after a lost race', async () => {
    setAccessToken('tok-1')
    const { end, tabs } = tab()
    const wait = vi.fn(() => {
      end.deliver(sharedToken('tok-2'))
      return Promise.resolve()
    })
    const send = sends(raceLost, minted('tok-never'))

    await expect(refreshAccessToken(send, breaker(), { tabs, wait })).resolves.toBe('refreshed')

    expect(send).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBe('tok-2')
  })

  it('sends nothing when the session ended while it waited its turn', async () => {
    const { locks, release } = busyLock()
    const end = fakeChannels()()
    const send = sends(minted('tok-never'))

    const outcome = refreshAccessToken(send, breaker(), { tabs: createTabLink({ locks, channel: end }) })
    end.deliver(sharedToken('tok-late'))
    clearAccessToken()
    release()

    await expect(outcome).resolves.toBe('deferred')
    expect(send).not.toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  it.each([
    ['a new token', minted('tok-2')],
    ['a refusal', refused(401, ['Unauthorized', undefined, 401])]
  ])('drops %s that arrives after the session ended', async (_label, reply) => {
    setAccessToken('tok-1')
    const { end, tabs } = tab()
    const b = breaker()
    const send = vi.fn(() => {
      clearAccessToken()
      return Promise.resolve(reply)
    })

    await expect(refreshAccessToken(send, b, { tabs })).resolves.toBe('deferred')

    expect(getAccessToken()).toBeNull()
    expect(end.sent).toEqual([])
    expect(b.reset).not.toHaveBeenCalled()
  })
})
