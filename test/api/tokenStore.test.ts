import { describe, expect, it } from 'vitest'

import { clearAccessToken, getAccessToken, getTokenEpoch, setAccessToken } from '@/api/tokenStore'

describe('tokenStore', () => {
  it('starts empty', () => {
    expect(getAccessToken()).toBeNull()
  })

  it('returns the token it was given', () => {
    setAccessToken('access-1')
    expect(getAccessToken()).toBe('access-1')
  })

  it('overwrites rather than appends, so a refresh replaces the expired token', () => {
    setAccessToken('access-1')
    setAccessToken('access-2')
    expect(getAccessToken()).toBe('access-2')
  })

  it('clears back to null', () => {
    setAccessToken('access-1')
    clearAccessToken()
    expect(getAccessToken()).toBeNull()
  })

  // What tells a refresh that was waiting, or a late message from another tab, that the session has ended meanwhile.
  it('counts every time the token is dropped, and nothing else', () => {
    const before = getTokenEpoch()

    setAccessToken('access-1')
    expect(getTokenEpoch()).toBe(before)

    clearAccessToken()
    expect(getTokenEpoch()).toBe(before + 1)

    clearAccessToken()
    expect(getTokenEpoch()).toBe(before + 2)
  })

  // The whole point of the module: nothing readable survives the tab. A regression here is an XSS
  // exfiltration path, so it is asserted rather than left to the doc comment.
  it('never writes the token to browser storage', () => {
    setAccessToken('access-1')
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    expect(document.cookie).toBe('')
  })
})
