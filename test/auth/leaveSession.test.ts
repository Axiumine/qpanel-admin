import { describe, expect, it } from 'vitest'

import { getAccessToken, setAccessToken } from '@/api/tokenStore'
import { leaveSession, LOGIN_PATH } from '@/auth/leaveSession'
import { getSession, setSession } from '@/auth/session'

import { stubLocationAssign } from '../helpers/location'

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
