import { afterEach, describe, expect, it, vi } from 'vitest'

import { getAccessToken, setAccessToken } from '@/api/tokenStore'
import {
  leaveSession,
  LOGIN_PATH,
  setSignOutAnnouncer,
  setSignOutUnconfirmed,
  UNCONFIRMED_SIGN_OUT_PATH
} from '@/auth/leaveSession'
import { getSession, setSession } from '@/auth/session'

import { stubLocationAssign } from '../helpers/location'

describe('leaveSession, and the other tabs', () => {
  afterEach(() => {
    setSignOutAnnouncer(undefined)
  })

  it('tells the other tabs before it clears anything, so that they leave as this one does', () => {
    const assign = stubLocationAssign()
    const seen: unknown[] = []

    setAccessToken('tok-1')
    setSignOutAnnouncer(() => seen.push(getAccessToken(), assign.mock.calls.length))

    leaveSession()

    expect(seen).toEqual(['tok-1', 0])
  })

  it('tells them once per departure', () => {
    stubLocationAssign()
    const announce = vi.fn()

    setSignOutAnnouncer(announce)
    leaveSession()
    leaveSession()

    expect(announce).toHaveBeenCalledTimes(2)
  })

  // A tab that leaves because a sibling said so must not say it again: the siblings would answer, and so on, until the pages unload.
  it('tells nobody when it is the answer to a sign-out that came from another tab', () => {
    const assign = stubLocationAssign()
    const announce = vi.fn()

    setSignOutAnnouncer(announce)
    setAccessToken('tok-1')
    leaveSession({ announce: false })

    expect(announce).not.toHaveBeenCalled()
    expect(getAccessToken()).toBeNull()
    expect(assign).toHaveBeenCalledExactlyOnceWith('/login')
  })

  it('leaves all the same where there is nobody to tell, and after the announcer was taken away', () => {
    const assign = stubLocationAssign()

    leaveSession()
    setSignOutAnnouncer(() => undefined)
    setSignOutAnnouncer(undefined)
    leaveSession()

    expect(assign).toHaveBeenCalledTimes(2)
  })
})

describe('leaveSession', () => {
  it('names the login page', () => {
    expect(LOGIN_PATH).toBe('/login')
  })

  // The exit is a `location.assign`, not a router navigation, because a router navigation is precisely what this must
  // not be: the urql client is a module singleton holding a document cache, so only a real page load guarantees the
  // next sign-in starts with nothing of this one's.
  it('clears the token and the identity, then loads the login page', () => {
    const assign = stubLocationAssign()
    setAccessToken('tok-1')
    setSession({ email: 'admin@example.test' })

    leaveSession()

    expect(getAccessToken()).toBeNull()
    expect(getSession()).toBeNull()
    expect(assign).toHaveBeenCalledExactlyOnceWith('/login')
  })

  // A fresh page load has asked for no sign-out: what it leaves with is the plain login page.
  it('starts with no sign-out to answer for', async () => {
    const assign = stubLocationAssign()
    vi.resetModules()
    const fresh = await import('@/auth/leaveSession')

    fresh.leaveSession()

    expect(assign).toHaveBeenCalledExactlyOnceWith('/login')
  })

  // However the page is left while a sign-out is unconfirmed (the sign-out itself, or the session ending under it), the
  // login page is told.
  it('says on the login page that the sign-out was not confirmed, for as long as it is not', () => {
    const assign = stubLocationAssign()
    setSignOutUnconfirmed(true)

    leaveSession()
    leaveSession()
    setSignOutUnconfirmed(false)
    leaveSession()

    expect(UNCONFIRMED_SIGN_OUT_PATH).toBe('/login?signout=unconfirmed')
    expect(assign.mock.calls).toEqual([['/login?signout=unconfirmed'], ['/login?signout=unconfirmed'], ['/login']])
  })

  it('clears before it leaves, so nothing renders a signed-in app while the page unloads', () => {
    const seen: unknown[] = []
    const assign = stubLocationAssign()
    assign.mockImplementation(() => {
      seen.push(getAccessToken(), getSession())
    })
    setAccessToken('tok-1')
    setSession({ email: 'admin@example.test' })

    leaveSession()

    expect(seen).toEqual([null, null])
  })
})
