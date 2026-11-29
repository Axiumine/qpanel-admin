import { describe, expect, it } from 'vitest'

import { createRefreshClient } from '@/api/client'
import { ENDPOINT } from '@/api/endpoints'
import { createTabLink } from '@/api/tabLink'
import { getAccessToken, setAccessToken } from '@/api/tokenStore'
import { createSessionRestorer } from '@/auth/restoreSession'
import { getSession, setSession } from '@/auth/session'

import { graphQLError, stubGraphQL } from '../helpers/graphql'
import { fakeChannels, fakeLocks, sharedToken } from '../helpers/tabs'

const minted = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

const refusedWith = (status: number, title: string) => ({ errors: [graphQLError(title, undefined, status)], status })

const raceLost = {
  errors: [graphQLError('Conflict', 'Refresh in progress, retry.', 409, 'REFRESH_RACE_RETRY')],
  status: 409
}

/** The pauses of a lost refresh race are over at once here. */
const restorer = () => createSessionRestorer(createRefreshClient(), { wait: () => Promise.resolve() })

describe('the session restorer', () => {
  describe('with a good refresh cookie', () => {
    it('stores the access token, opens a session whose identity is not known, and answers true', async () => {
      stubGraphQL({ Refresh: minted('tok-1') })

      await expect(restorer()()).resolves.toBe(true)

      expect(getAccessToken()).toBe('tok-1')
      expect(getSession()).toEqual({ email: null })
    })

    it('sends one refresh: to the refresh endpoint, as a POST, with the cookie, and no bearer', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-1') })

      await restorer()()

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

    it('retries a refresh that lost the race with another tab, and still restores', async () => {
      const stub = stubGraphQL({ Refresh: [raceLost, minted('tok-2')] })

      await expect(restorer()()).resolves.toBe(true)

      expect(stub.calls).toHaveLength(2)
      expect(getAccessToken()).toBe('tok-2')
    })
  })

  describe('among the tabs of a browser', () => {
    it('takes the token a sibling shares while this tab waits its turn, with no refresh of its own', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-never') })
      const { locks } = fakeLocks()
      let release = () => {}
      const held = new Promise<void>((resolve) => (release = resolve))
      void locks.request('qpanel:refresh', () => held)
      const end = fakeChannels()()

      const restored = createSessionRestorer(createRefreshClient(), { tabs: createTabLink({ locks, channel: end }) })()
      end.deliver(sharedToken('tok-2'))
      release()

      await expect(restored).resolves.toBe(true)
      expect(stub.calls).toEqual([])
      expect(getAccessToken()).toBe('tok-2')
      expect(getSession()).toEqual({ email: null })
    })

    it('tells the sibling tabs the token it restored with', async () => {
      stubGraphQL({ Refresh: minted('tok-1') })
      const end = fakeChannels()()

      await createSessionRestorer(createRefreshClient(), { tabs: createTabLink({ channel: end }) })()

      expect(end.sent).toEqual([sharedToken('tok-1')])
    })
  })

  describe('with nothing to restore', () => {
    it.each([
      ['no refresh cookie, which the service answers 401', refusedWith(401, 'Unauthorized')],
      ['a refresh cookie nobody honours, which it answers 499', refusedWith(499, 'Token required')],
      ['an account that is gone, which it answers 412', refusedWith(412, 'Precondition Failed')],
      ['a refresh token it already consumed, which it answers 498', refusedWith(498, 'Invalid token')],
      ['a rate limit', refusedWith(429, 'Too Many Requests')],
      ['a server error', refusedWith(500, 'Internal Server Error')]
    ])('answers false for %s, and opens no session', async (_label, reply) => {
      stubGraphQL({ Refresh: reply })

      await expect(restorer()()).resolves.toBe(false)

      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    it('answers false when the service cannot be reached', async () => {
      stubGraphQL({ Refresh: { networkError: 'offline' } })

      await expect(restorer()()).resolves.toBe(false)

      expect(getSession()).toBeNull()
    })

    it('answers false after four lost races in a row', async () => {
      const stub = stubGraphQL({ Refresh: raceLost })

      await expect(restorer()()).resolves.toBe(false)

      expect(stub.calls).toHaveLength(4)
    })

    it('answers false for a refresh that reports failure', async () => {
      stubGraphQL({ Refresh: { data: { refresh: { status: false, accessToken: 'tok-1' } } } })

      await expect(restorer()()).resolves.toBe(false)

      expect(getAccessToken()).toBeNull()
    })
  })

  describe('asked more than once', () => {
    it('shares one refresh between callers that ask while it is in flight', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-1') })
      const restore = restorer()

      const answers = await Promise.all([restore(), restore(), restore()])

      expect(answers).toEqual([true, true, true])
      expect(stub.calls).toHaveLength(1)
    })

    it('answers true without a request once the session is open', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-1') })
      const restore = restorer()
      await restore()

      await expect(restore()).resolves.toBe(true)

      expect(stub.calls).toHaveLength(1)
    })

    it('remembers a refusal for the page load: no second refresh', async () => {
      const stub = stubGraphQL({ Refresh: refusedWith(401, 'Unauthorized') })
      const restore = restorer()

      await expect(restore()).resolves.toBe(false)
      await expect(restore()).resolves.toBe(false)

      expect(stub.calls).toHaveLength(1)
    })

    it('does not let a remembered refusal shadow a sign-in made afterwards', async () => {
      stubGraphQL({ Refresh: refusedWith(401, 'Unauthorized') })
      const restore = restorer()
      await restore()

      setSession({ email: 'admin@example.test' })

      await expect(restore()).resolves.toBe(true)
    })
  })

  it('does not ask when this page load is already signed in', async () => {
    const stub = stubGraphQL({ Refresh: minted('tok-never') })
    setAccessToken('tok-1')
    setSession({ email: 'admin@example.test' })

    await expect(restorer()()).resolves.toBe(true)

    expect(stub.calls).toEqual([])
    expect(getAccessToken()).toBe('tok-1')
    expect(getSession()).toEqual({ email: 'admin@example.test' })
  })

  // The restorer's refresh runs on a client with no auth exchange: a failed one must not call the app's
  // `onSessionLost`, which is a full page load and would throw away the `?redirect=` the guard writes. There is nothing
  // to observe it with here: the proof is that the restorer takes no such callback at all, and that a refusal comes
  // back as `false` instead of as a navigation.
  it('turns a refusal into a plain answer, never into a navigation', async () => {
    stubGraphQL({ Refresh: refusedWith(401, 'Unauthorized') })

    await expect(restorer()()).resolves.toBe(false)
  })
})
