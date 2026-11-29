import { afterEach, describe, expect, it, vi } from 'vitest'

import { createGraphQLClient, createRefreshClient } from '@/api/client'
import { CTX_ADMIN_RESOURCE, CTX_LOGOUT, CTX_PUBLIC_AUTHORIZATION, ENDPOINT } from '@/api/endpoints'
import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { SessionDocument } from '@/api/operations/adminResource/session'
import { LogoutDocument } from '@/api/operations/logout/logout'
import { LoginAdminDocument } from '@/api/operations/publicAuthorization/loginAdmin'
import { SetupAdminDocument } from '@/api/operations/publicAuthorization/setupAdmin'
import { SetupStatusDocument } from '@/api/operations/publicAuthorization/setupStatus'
import { createTabLink } from '@/api/tabLink'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/api/tokenStore'

import { codedError, graphQLError, stubGraphQL } from '../helpers/graphql'
import { fakeChannels, sharedToken } from '../helpers/tabs'

const SESSION = { session: { expiresAt: '2026-11-27T12:00:00.000Z' } }

const refreshed = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

const expired = { errors: [graphQLError('Invalid token', undefined, 498)], status: 498 }

/**
 * What the refresh service answers the loser of a multi-tab refresh race: a 409 carrying the one `extensions.code` of
 * that service, and no token of any kind, since the grace branch mints nothing.
 */
const raceLost = {
  errors: [graphQLError('Conflict', 'Refresh in progress, retry.', 409, 'REFRESH_RACE_RETRY')],
  status: 409
}

// Every client built here gets its own controller, aborted once the test ends: this suite constructs a `Client` per
// test, and without this its `online` listeners would accumulate on the shared jsdom `window` for every test this file
// runs.
// The pauses of a lost refresh race are over at once here: how long each lasts is `refreshAccessToken`'s own test.
const setup = (now?: () => number) => {
  const controller = new AbortController()
  afterEach(() => controller.abort())

  const onSessionLost = vi.fn()
  const wait = vi.fn((_milliseconds: number) => Promise.resolve())
  const options = now === undefined ? { onSessionLost, wait } : { onSessionLost, wait, now }
  return { client: createGraphQLClient({ ...options, signal: controller.signal }), onSessionLost, wait }
}

const session = (client: ReturnType<typeof setup>['client']) => client.query(SessionDocument, {}, CTX_ADMIN_RESOURCE).toPromise()

const refreshCalls = (calls: readonly { operationName: string }[]) => calls.filter((call) => call.operationName === 'Refresh')

describe('createGraphQLClient', () => {
  it('defaults to the admin-resource endpoint and sends the refresh cookie', async () => {
    const stub = stubGraphQL({ Session: { data: SESSION } })
    setAccessToken('tok-1')

    const { client } = setup()
    await client.query(SessionDocument, {}).toPromise()

    expect(stub.calls[0]?.url).toBe(ENDPOINT.adminResource)
    // Without `credentials: 'include'` the httpOnly refresh cookie never leaves the browser and every reload ends at
    // the login page.
    expect(stub.calls[0]?.credentials).toBe('include')
  })

  // urql defaults queries to GET (`preferGetMethod: 'within-url-limit'`), and every service builds its ApolloServer
  // with `csrfPrevention: true`, which rejects a GET carrying none of the preflight headers urql omits. Left at the
  // default, every query short enough to fit in a URL fails while mutations succeed.
  it('sends queries as POST, not GET', async () => {
    const stub = stubGraphQL({ Session: { data: SESSION } })
    setAccessToken('tok-1')

    const { client } = setup()
    await session(client)

    expect(stub.calls[0]?.method).toBe('POST')
    expect(stub.calls[0]?.url).toBe(ENDPOINT.adminResource)
  })

  it('sends the access token as `Bearer access:<token>`', async () => {
    const stub = stubGraphQL({ Session: { data: SESSION } })
    setAccessToken('tok-1')

    const { client } = setup()
    await session(client)

    // The `access:` prefix is not decoration: the service refuses any other header with a 498.
    expect(stub.calls[0]?.authorization).toBe('Bearer access:tok-1')
  })

  // The token goes only where it is checked: an admin signing in again from a stale tab must not hand the old one to
  // the endpoint that is about to issue a new one.
  it('does not send the access token to the public endpoint even when it holds one', async () => {
    const stub = stubGraphQL({ SetupStatus: { data: { setupStatus: { adminExists: true } } } })
    setAccessToken('tok-1')

    const { client } = setup()
    await client.query(SetupStatusDocument, {}, CTX_PUBLIC_AUTHORIZATION).toPromise()

    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]?.authorization).toBeNull()
  })

  // Nothing to send is nothing sent: the refresh could not reach the service, so the operation goes out as it is rather
  // than with a header that says `access:null`.
  it('sends no Authorization header when there is no token to send', async () => {
    const stub = stubGraphQL({ Refresh: { networkError: 'offline' }, Session: { data: SESSION } })
    clearAccessToken()

    const { client } = setup()
    await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Refresh', 'Session'])
    expect(stub.calls[1]?.authorization).toBeNull()
  })

  it('sends no Authorization header to the public endpoint, and does not refresh for it', async () => {
    const stub = stubGraphQL({ LoginAdmin: { data: { loginAdmin: { accessToken: 'tok-1' } } } })
    clearAccessToken()

    const { client } = setup()
    await client
      .mutation(
        LoginAdminDocument,
        { email: 'admin@example.test', password: 'a made-up password', rememberMe: false },
        CTX_PUBLIC_AUTHORIZATION
      )
      .toPromise()

    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]?.url).toBe(ENDPOINT.publicAuthorization)
    expect(stub.calls[0]?.authorization).toBeNull()
  })

  // The page-reload story: the access token lives in memory, a reload wipes it, and the first authenticated operation
  // after the reload re-mints it from the cookie instead of bouncing the admin to the login page.
  it('refreshes before sending when there is no token yet', async () => {
    const stub = stubGraphQL({ Refresh: refreshed('tok-2'), Session: { data: SESSION } })
    clearAccessToken()

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Refresh', 'Session'])
    expect(stub.calls[0]?.url).toBe(ENDPOINT.adminAuthorization)
    expect(stub.calls[0]?.credentials).toBe('include')
    expect(stub.calls[1]?.authorization).toBe('Bearer access:tok-2')
    expect(result.data).toEqual(SESSION)
    expect(getAccessToken()).toBe('tok-2')
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  // Two operations that need a token while there is none must share one refresh: each rotation consumes the cookie,
  // so a second one in flight would present a token the first has just spent.
  it('sends one refresh for operations that start together without a token', async () => {
    const stub = stubGraphQL({
      Refresh: refreshed('tok-2'),
      Session: { data: SESSION },
      Logout: { data: { logout: true } }
    })
    clearAccessToken()

    const { client, onSessionLost } = setup()
    await Promise.all([session(client), client.mutation(LogoutDocument, {}, CTX_LOGOUT).toPromise()])

    expect(refreshCalls(stub.calls)).toHaveLength(1)
    expect(stub.calls.filter((call) => call.operationName !== 'Refresh').map((call) => call.authorization)).toEqual([
      'Bearer access:tok-2',
      'Bearer access:tok-2'
    ])
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  it('refreshes and retries when the token has expired', async () => {
    const stub = stubGraphQL({ Session: [expired, { data: SESSION }], Refresh: refreshed('tok-2') })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Session', 'Refresh', 'Session'])
    expect(stub.calls[0]?.authorization).toBe('Bearer access:tok-1')
    expect(stub.calls[2]?.authorization).toBe('Bearer access:tok-2')
    expect(result.error).toBeUndefined()
    expect(result.data).toEqual(SESSION)
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  // A resolver of the resource service that finds the session gone answers a 200 whose only signal is the code.
  it('refreshes and retries on the code UNAUTHENTICATED, with no 498 in sight', async () => {
    const stub = stubGraphQL({
      Session: [{ errors: [codedError('UNAUTHENTICATED', 'Authentication required')] }, { data: SESSION }],
      Refresh: refreshed('tok-2')
    })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Session', 'Refresh', 'Session'])
    expect(result.data).toEqual(SESSION)
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  it('does not retry a failure that is not 498', async () => {
    const stub = stubGraphQL({
      Session: { errors: [graphQLError('Invalid data', undefined, 400)], status: 400 },
      Refresh: refreshed('tok-2')
    })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Session'])
    expect(result.error?.message).toContain('Invalid data')
    expect(getAccessToken()).toBe('tok-1')
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  it('ends the session when the refresh mutation reports failure', async () => {
    const stub = stubGraphQL({ Session: expired, Refresh: { data: { refresh: { status: false, accessToken: '' } } } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
    // Sent once. The retry loop is for the lost race and nothing else: re-sending a cookie the service has already
    // refused would triple the cost of every genuine expiry.
    expect(refreshCalls(stub.calls)).toHaveLength(1)
  })

  // `status: false` with a token in the same payload is a contradiction, and the reason the check is an `&&` chain
  // rather than a token test alone: the flag is the service's answer, the token is only what it hands over when the
  // answer was yes. Taking the token here would revive a session the service has just said is over.
  it('ends the session when the refresh reports failure but still returns a token', async () => {
    stubGraphQL({ Session: expired, Refresh: { data: { refresh: { status: false, accessToken: 'tok-2' } } } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  // A body with no `data` at all: the field is non-null in the schema, so Apollo nulls the whole response rather than
  // the one field. Nothing is left to read the status off.
  it('ends the session when the refresh answers without data', async () => {
    stubGraphQL({ Session: expired, Refresh: {} })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  // `status: true` with an empty token is the one case the schema cannot express: the field is non-null, so a blank
  // string is the service saying it minted nothing.
  it('ends the session when the refresh returns an empty token', async () => {
    stubGraphQL({ Session: expired, Refresh: { data: { refresh: { status: true, accessToken: '' } } } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  it('ends the session when the refresh itself errors', async () => {
    stubGraphQL({ Session: expired, Refresh: { errors: [graphQLError('Session not found', undefined, 401)], status: 401 } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  // The refresh service answers 498 when the cookie names a session that is gone. That is the end, not a cue to
  // refresh again: a loop here would hammer the endpoint with a token it has already refused.
  it('ends the session when the refresh answers 498, without asking again', async () => {
    const stub = stubGraphQL({ Session: expired, Refresh: expired })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(refreshCalls(stub.calls)).toHaveLength(1)
    expect(onSessionLost).toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
  })

  /*
   * The whole point of the grace window. Two tabs reload together, both send the same refresh cookie, one loses, and
   * the loser must not be logged out of every session it has. The service answers a code rather than a 498, and the
   * client sends the refresh again with the cookie the winner has by then written into the shared jar.
   */
  it('retries a refresh that lost a multi-tab race and keeps the session', async () => {
    const stub = stubGraphQL({ Session: [expired, { data: SESSION }], Refresh: [raceLost, refreshed('tok-2')] })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Session', 'Refresh', 'Refresh', 'Session'])
    expect(result.error).toBeUndefined()
    expect(result.data).toEqual(SESSION)
    expect(getAccessToken()).toBe('tok-2')
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  // Two retries, not one: a tab can lose twice in a row when three are restored at once, and the second retry is the
  // difference between an unlucky admin staying signed in and being sent back to the login page.
  it('retries a second time and still keeps the session', async () => {
    const stub = stubGraphQL({ Session: [expired, { data: SESSION }], Refresh: [raceLost, raceLost, refreshed('tok-2')] })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(refreshCalls(stub.calls)).toHaveLength(3)
    expect(result.data).toEqual(SESSION)
    expect(getAccessToken()).toBe('tok-2')
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  // And it stops. A service answering the same code forever is not a race any more, and a client that keeps asking
  // would hammer the refresh endpoint into its own rate limiter on every operation. The session stays: nothing judged it.
  it('gives up after three retries, keeps the session, and does not ask again inside the cooldown', async () => {
    const time = 1_000_000
    const stub = stubGraphQL({ Session: expired, Refresh: raceLost })
    setAccessToken('tok-1')

    const { client, onSessionLost, wait } = setup(() => time)
    const result = await session(client)

    expect(refreshCalls(stub.calls)).toHaveLength(4)
    expect(wait.mock.calls).toEqual([[250], [1_000], [3_000]])
    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
    expect(result.error).toBeDefined()

    await session(client)
    expect(refreshCalls(stub.calls)).toHaveLength(4)
  })

  it('pauses on its own timer between two sends when it is given none', async () => {
    const controller = new AbortController()
    afterEach(() => controller.abort())
    const stub = stubGraphQL({ Session: [expired, { data: SESSION }], Refresh: [raceLost, refreshed('tok-2')] })
    setAccessToken('tok-1')
    const started = performance.now()

    const result = await session(createGraphQLClient({ onSessionLost: vi.fn(), signal: controller.signal }))

    expect(performance.now() - started).toBeGreaterThanOrEqual(240)
    expect(refreshCalls(stub.calls)).toHaveLength(2)
    expect(result.data).toEqual(SESSION)
  })

  it.each([
    ['401 no session', 401],
    ['412 account gone', 412],
    ['499 token missing', 499]
  ])('ends the session on %s', async (_label, status) => {
    stubGraphQL({ Session: { errors: [graphQLError('Fine', undefined, status)], status } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBeNull()
  })

  it('ends the session on the resource service code FORBIDDEN', async () => {
    stubGraphQL({ Session: { errors: [codedError('FORBIDDEN', 'Forbidden')], status: 403 } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBeNull()
  })

  it('keeps the session on an ordinary domain failure', async () => {
    stubGraphQL({ Session: { errors: [codedError('BAD_USER_INPUT', 'Invalid input')], status: 400 } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    await session(client)

    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
  })

  /*
   * The public endpoint has no session to end. A wrong password is a 401 there and a wrong setup token a 403, and
   * `leaveSession` reloads the page: doing that under the form that is showing the error would erase the error.
   */
  it.each([
    ['a wrong password, 401', 401],
    ['a wrong setup token, 403', 403],
    ['an existing admin, 409', 409],
    ['a missing account, 412', 412]
  ])('keeps everything on the public endpoint after %s', async (_label, status) => {
    stubGraphQL({ SetupAdmin: { errors: [graphQLError('Refused', undefined, status)], status } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await client
      .mutation(
        SetupAdminDocument,
        { email: 'admin@example.test', password: 'a made-up password', setupToken: 'a made-up setup token' },
        CTX_PUBLIC_AUTHORIZATION
      )
      .toPromise()

    expect(result.error).toBeDefined()
    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
  })

  // A dropped connection is not a dead session: the admin is almost certainly still signed in and the wifi is not.
  // Logging them out here would lose whatever they were typing.
  it('keeps the session on a transport failure', async () => {
    stubGraphQL({ Session: { networkError: 'offline' } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(result.error?.networkError).toBeDefined()
    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
  })

  /*
   * The same policy, but for the refresh itself rather than for the query that triggered it: a transport failure never
   * reaches the server, so nothing here says the session is over. Breaking the retry loop on *any* non-race failure,
   * transport included, would end the session unconditionally, and a dropped connection mid-reload would force a
   * logout an admin who was still signed in never asked for.
   */
  it('keeps the session when the refresh itself cannot reach the server', async () => {
    stubGraphQL({ Session: expired, Refresh: { networkError: 'offline' } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
    // The queued operation still gets an answer: it retries with the token it already had, which the stub answers with
    // the same 498 it started with, since nothing minted a new one.
    expect(result.error).toBeDefined()
  })

  // A server fault behind the refresh (a deploy, a database that is down, a gateway with no upstream) says nothing
  // about the cookie: the admin keeps the page and what was typed in it.
  it.each([500, 502, 503, 504])('keeps the session when the refresh answers %d', async (status) => {
    stubGraphQL({ Session: expired, Refresh: { errors: [graphQLError('Internal Server Error', undefined, status)], status } })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup()
    const result = await session(client)

    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
    expect(result.error).toBeDefined()
  })

  // The refresh service rate-limits the refresh itself. A 429 is a refusal to look at the cookie, not a verdict on the
  // session, so it keeps the session and backs off like an outage does.
  it('keeps the session when the refresh is rate-limited, and does not ask again inside the cooldown', async () => {
    let time = 1_000_000
    const stub = stubGraphQL({
      Session: expired,
      Refresh: { errors: [graphQLError('Too many requests', undefined, 429)], status: 429 }
    })
    setAccessToken('tok-1')

    const { client, onSessionLost } = setup(() => time)

    await session(client)
    expect(onSessionLost).not.toHaveBeenCalled()
    expect(getAccessToken()).toBe('tok-1')
    expect(refreshCalls(stub.calls)).toHaveLength(1)

    time += 999
    await session(client)
    expect(refreshCalls(stub.calls)).toHaveLength(1)

    time += 1
    await session(client)
    expect(refreshCalls(stub.calls)).toHaveLength(2)
  })

  /*
   * The backoff itself. During a sustained outage every operation that hits an auth error would fire its own refresh
   * attempt with nothing between them; these cover the cooldown that now sits between one failure and the next attempt.
   */
  describe('refresh backoff', () => {
    it('opens a cooldown after a transport failure and makes no network call while it is open', async () => {
      let time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: { networkError: 'offline' } })
      setAccessToken('tok-1')

      const { client, onSessionLost } = setup(() => time)

      // First operation: the transport failure opens a 1s cooldown and leaves the session as is.
      await session(client)
      expect(refreshCalls(stub.calls)).toHaveLength(1)
      expect(onSessionLost).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-1')

      // A second, later operation still inside the window: refreshAuth must not touch the network at all, even though
      // this operation's own 498 still asks for one.
      time += 999
      const result = await session(client)
      expect(refreshCalls(stub.calls)).toHaveLength(1)
      expect(result.error).toBeDefined()
      expect(onSessionLost).not.toHaveBeenCalled()
    })

    it('calls Refresh again once the cooldown has elapsed', async () => {
      let time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: [{ networkError: 'offline' }, refreshed('tok-2')] })
      setAccessToken('tok-1')

      const { client } = setup(() => time)

      await session(client) // opens the 1s cooldown
      time += 1_000 // the window is `now() < openUntil`, so exactly the boundary already reads as closed
      await session(client)

      expect(refreshCalls(stub.calls)).toHaveLength(2)
      expect(getAccessToken()).toBe('tok-2')
    })

    it('resets the cooldown to 1s after a successful refresh, instead of continuing the backoff', async () => {
      let time = 1_000_000
      const stub = stubGraphQL({
        Session: expired,
        Refresh: [{ networkError: 'offline' }, refreshed('tok-2'), { networkError: 'offline' }]
      })
      setAccessToken('tok-1')

      const { client } = setup(() => time)

      await session(client) // 1st failure: opens a 1s cooldown
      time += 1_000
      await session(client) // cooldown elapsed: Refresh succeeds and resets the breaker
      expect(getAccessToken()).toBe('tok-2')

      await session(client) // 2nd failure, the first since the reset: reopens at 1s, not 2s

      // If the reset above had not happened, this run would be at n=2 and would still be inside a 2s window here; only
      // a window that reopened at 1s has already closed by this point.
      time += 1_000
      await session(client)

      expect(refreshCalls(stub.calls)).toHaveLength(4)
    })

    it("resets the cooldown on the browser's online event", async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: [{ networkError: 'offline' }, refreshed('tok-2')] })
      setAccessToken('tok-1')

      const { client } = setup(() => time)

      await session(client) // opens the cooldown; `time` never advances past it on its own
      window.dispatchEvent(new Event('online'))
      await session(client) // same instant: only the reset, not elapsed time, lets this one call Refresh

      expect(refreshCalls(stub.calls)).toHaveLength(2)
      expect(getAccessToken()).toBe('tok-2')
    })

    // Same behaviour, but for a caller that passes no `signal` at all: production's shape, where the client lives as
    // long as the page. Built without `setup`'s controller on purpose: there is nothing to abort, and that omission is
    // exactly what this test exercises.
    it('resets the cooldown on the online event when no signal is given', async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: [{ networkError: 'offline' }, refreshed('tok-2')] })
      setAccessToken('tok-1')

      const client = createGraphQLClient({ onSessionLost: vi.fn(), now: () => time })

      await session(client) // opens the cooldown
      window.dispatchEvent(new Event('online'))
      await session(client) // same instant: only the reset lets this one call Refresh

      expect(refreshCalls(stub.calls)).toHaveLength(2)
      expect(getAccessToken()).toBe('tok-2')
    })

    /*
     * `signal === undefined ? undefined : { signal }` and a bare `{ signal }` behave identically to `addEventListener`
     * at runtime (a `signal: undefined` option is the same no-op as no options object), so nothing short of a spy on
     * the call itself tells a caller-less client apart from one that always wraps. This is exactly why the ternary
     * exists rather than always writing `{ signal }`: the object form is what `exactOptionalPropertyTypes` refuses to
     * typecheck when `signal` is absent (see the comment above the call in src/api/client.ts).
     */
    it('passes no options object to addEventListener when there is no signal to carry', () => {
      const spy = vi.spyOn(window, 'addEventListener')

      createGraphQLClient({ onSessionLost: vi.fn() })

      const controller = new AbortController()
      createGraphQLClient({ onSessionLost: vi.fn(), signal: controller.signal })

      expect(spy.mock.calls.filter(([type]) => type === 'online')).toEqual([
        ['online', expect.any(Function), undefined],
        ['online', expect.any(Function), { signal: controller.signal }]
      ])
    })

    // Once the caller aborts its signal, the listener this client registered is gone, and an `online` event reaching
    // the shared jsdom `window` after that must not touch this client's breaker.
    it('stops resetting the cooldown once its signal is aborted', async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: { networkError: 'offline' } })
      setAccessToken('tok-1')

      const controller = new AbortController()
      const client = createGraphQLClient({ onSessionLost: vi.fn(), now: () => time, signal: controller.signal })

      await session(client) // opens the cooldown
      controller.abort()
      window.dispatchEvent(new Event('online')) // the listener is gone: this must not reset the breaker
      const result = await session(client) // still inside the cooldown that opened above

      expect(refreshCalls(stub.calls)).toHaveLength(1)
      expect(result.error).toBeDefined()
    })

    // The other half: a signal aborted before the client is even built must register no listener in the first place,
    // not register one and remove it a tick later.
    it('registers no online listener when the signal is already aborted', async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: { networkError: 'offline' } })
      setAccessToken('tok-1')

      const controller = new AbortController()
      controller.abort()
      const client = createGraphQLClient({ onSessionLost: vi.fn(), now: () => time, signal: controller.signal })

      await session(client) // opens the cooldown
      window.dispatchEvent(new Event('online')) // no listener was ever added: this does nothing
      const result = await session(client) // still inside the cooldown that opened above

      expect(refreshCalls(stub.calls)).toHaveLength(1)
      expect(result.error).toBeDefined()
    })

    it('does not open a cooldown when the refresh reports terminal failure', async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: { data: { refresh: { status: false, accessToken: '' } } } })
      setAccessToken('tok-1')

      const { client, onSessionLost } = setup(() => time)

      await session(client) // terminal: ends the session, but must not touch the breaker
      await session(client) // same instant: a cooldown here would be a failure that never happened

      expect(refreshCalls(stub.calls)).toHaveLength(2)
      expect(onSessionLost).toHaveBeenCalledTimes(2)
    })

    it('does not open a cooldown for a lost refresh race', async () => {
      const time = 1_000_000
      const stub = stubGraphQL({ Session: expired, Refresh: [raceLost, refreshed('tok-2'), refreshed('tok-3')] })
      setAccessToken('tok-1')

      const { client } = setup(() => time)

      await session(client) // wins the race on retry: no failure anywhere in this call
      expect(getAccessToken()).toBe('tok-2')

      await session(client) // same instant: a cooldown here would gate this second refresh instead of calling it

      expect(refreshCalls(stub.calls)).toHaveLength(3)
      expect(getAccessToken()).toBe('tok-3')
    })
  })
})

describe('createGraphQLClient among the tabs of a browser', () => {
  const tab = () => {
    const controller = new AbortController()
    afterEach(() => controller.abort())

    const end = fakeChannels()()
    const onSessionLost = vi.fn()
    const client = createGraphQLClient({ onSessionLost, tabs: createTabLink({ channel: end }), signal: controller.signal })
    return { client, end, onSessionLost }
  }

  it('tells the sibling tabs the token it refreshed', async () => {
    stubGraphQL({ Session: [expired, { data: SESSION }], Refresh: refreshed('tok-2') })
    setAccessToken('tok-1')
    const { client, end } = tab()

    await session(client)

    expect(end.sent).toEqual([sharedToken('tok-2')])
  })

  // The request left with a token a sibling replaced while it was in flight: the refusal is about the old one.
  it.each([
    ['a 498', expired],
    ['the code UNAUTHENTICATED', { errors: [codedError('UNAUTHENTICATED', 'Authentication required')] }]
  ])('sends again with the sibling token, without refreshing, after %s', async (_label, refusal) => {
    let answer = () => {}
    const gate = new Promise<void>((resolve) => (answer = resolve))
    const stub = stubGraphQL({ Session: [{ ...refusal, gate }, { data: SESSION }], Refresh: refreshed('tok-never') })
    setAccessToken('tok-1')
    const { client, end, onSessionLost } = tab()

    const result = session(client)
    await vi.waitFor(() => {
      expect(stub.calls).toHaveLength(1)
    })
    end.deliver(sharedToken('tok-2'))
    answer()

    await expect(result).resolves.toMatchObject({ data: SESSION })
    expect(stub.calls.map((call) => [call.operationName, call.authorization])).toEqual([
      ['Session', 'Bearer access:tok-1'],
      ['Session', 'Bearer access:tok-2']
    ])
    expect(onSessionLost).not.toHaveBeenCalled()
  })

  it('stays signed out when a sibling token arrives after the session ended', async () => {
    stubGraphQL({ Session: { errors: [graphQLError('Unauthorized', undefined, 401)], status: 401 } })
    setAccessToken('tok-1')
    const { client, end, onSessionLost } = tab()

    await session(client)
    end.deliver(sharedToken('tok-2'))

    expect(onSessionLost).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBeNull()
  })
})

describe('createRefreshClient', () => {
  it('sends the refresh to the refresh endpoint as a POST, with the cookie and no bearer, whatever token is held', async () => {
    const stub = stubGraphQL({ Refresh: refreshed('tok-2') })
    setAccessToken('tok-1')

    await createRefreshClient().mutation(RefreshDocument, {}).toPromise()

    expect(stub.calls).toEqual([
      {
        operationName: 'Refresh',
        variables: {},
        url: ENDPOINT.adminAuthorization,
        method: 'POST',
        authorization: null,
        credentials: 'include'
      }
    ])
  })

  it('sends a query as a POST too', async () => {
    const stub = stubGraphQL({ Session: { data: SESSION } })

    await createRefreshClient().query(SessionDocument, {}).toPromise()

    expect(stub.calls[0]?.method).toBe('POST')
  })

  // The point of a client of its own: a refusal is an answer, not an event. The app's client would end the session on
  // it and load the login page.
  it('does not refresh by itself, and does not retry a refusal', async () => {
    const stub = stubGraphQL({ Refresh: expired })

    const result = await createRefreshClient().mutation(RefreshDocument, {}).toPromise()

    expect(result.error?.response).toBeDefined()
    expect(stub.calls).toHaveLength(1)
  })
})
