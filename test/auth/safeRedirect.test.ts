import { describe, expect, it } from 'vitest'

import { HOME_PATH, safeRedirect } from '@/auth/safeRedirect'

describe('safeRedirect', () => {
  it('goes home when there is nothing to go back to', () => {
    expect(safeRedirect(undefined)).toBe(HOME_PATH)
    expect(HOME_PATH).toBe('/')
  })

  it.each([
    ['a path', '/clients', '/clients'],
    ['a path with a query', '/clients?page=2&sort=name', '/clients?page=2&sort=name'],
    ['a path with a hash', '/clients/42#notes', '/clients/42#notes'],
    ['a path with everything', '/clients/42?tab=domains#top', '/clients/42?tab=domains#top'],
    ['the root', '/', '/'],
    ['an absolute URL of this origin', `${window.location.origin}/clients?x=1#y`, '/clients?x=1#y']
  ])('keeps %s', (_label, candidate, expected) => {
    expect(safeRedirect(candidate)).toBe(expected)
  })

  it.each([
    ['an absolute URL of another site', 'https://evil.example/phish'],
    ['a protocol-relative URL', '//evil.example/phish'],
    ['a backslash host', '/\\evil.example'],
    ['a tab a browser drops before it reads a protocol-relative URL', '/\t/evil.example'],
    ['a newline a browser drops before it reads a protocol-relative URL', '/\n/evil.example'],
    ['a javascript URL', 'javascript:alert(1)'],
    ['a data URL', 'data:text/html,<script>alert(1)</script>'],
    ['something that does not parse', '//'],
    ['a host that does not parse', 'http://'],
    ['a different port of the same host', `${window.location.protocol}//${window.location.hostname}:1/x`],
    ['a dot segment that leaves a protocol-relative path', '/.//evil.example'],
    ['an absolute URL of this origin with a doubled slash', `${window.location.origin}//evil.example`],
    ['a blob URL of this origin', `blob:${window.location.origin}/login`]
  ])('goes home instead of %s', (_label, candidate) => {
    expect(safeRedirect(candidate)).toBe(HOME_PATH)
  })

  // Signing in from the login page and being sent back to it would show the same form again.
  it.each(['/login', '/login?redirect=%2Fclients', '/setup', '/setup#top'])(
    'goes home instead of the sign-in page %s',
    (candidate) => {
      expect(safeRedirect(candidate)).toBe(HOME_PATH)
    }
  )

  it('keeps a path that merely starts like a sign-in page', () => {
    expect(safeRedirect('/login-history')).toBe('/login-history')
    expect(safeRedirect('/setups')).toBe('/setups')
  })

  it('returns the parsed address, not the candidate text', () => {
    expect(safeRedirect('/a/../clients')).toBe('/clients')
  })
})
