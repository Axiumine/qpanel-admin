import { describe, expect, it } from 'vitest'

import { accountToFormInput, EMPTY_ACCOUNT } from '@/accounts/form'
import {
  accountSchema,
  AUTH_DATABASE_MAX,
  HOST_PATTERN_MAX,
  PASSWORD_MAX_BYTES,
  passwordVariables,
  USERNAME_MAX
} from '@/accounts/schemas'

const VALID = { ...EMPTY_ACCOUNT, username: 'app_user' }

const account = (engine: 'MONGODB' | 'REDIS' | 'POSTGRES' | 'MYSQL', overrides: Record<string, unknown> = {}) =>
  accountSchema(engine).safeParse({ ...VALID, ...overrides })

const issuesOf = (result: { error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path.map(String).join('.'), issue.message])

describe('accountSchema', () => {
  it('turns a form into what the account mutations take: the username and notes trimmed, a blank as null', () => {
    expect(account('POSTGRES', { username: '  app  ', notes: '  note  ' }).data).toEqual({
      username: 'app',
      authDatabase: null,
      hostPattern: null,
      password: '',
      notes: 'note'
    })
    expect(account('POSTGRES', { notes: '   ' }).data?.notes).toBeNull()
  })

  describe('the username', () => {
    it('is needed', () => {
      expect(issuesOf(account('POSTGRES', { username: '   ' }))).toEqual([['username', 'Enter the username.']])
    })

    it('takes 128 characters after the trim and refuses 129', () => {
      expect(account('POSTGRES', { username: ` ${'u'.repeat(USERNAME_MAX)} ` }).success).toBe(true)
      expect(issuesOf(account('POSTGRES', { username: 'u'.repeat(USERNAME_MAX + 1) }))).toEqual([
        ['username', 'The username is at most 128 characters.']
      ])
    })
  })

  it('takes notes of 10000 characters and refuses 10001', () => {
    expect(account('POSTGRES', { notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(account('POSTGRES', { notes: 'n'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })

  describe('the authentication database', () => {
    it('is MongoDB, trimmed, with a blank as null', () => {
      expect(account('MONGODB', { authDatabase: '  admin  ' }).data?.authDatabase).toBe('admin')
      expect(account('MONGODB', { authDatabase: '  ' }).data?.authDatabase).toBeNull()
    })

    it('takes 64 characters and refuses 65', () => {
      expect(account('MONGODB', { authDatabase: 'd'.repeat(AUTH_DATABASE_MAX) }).success).toBe(true)
      expect(issuesOf(account('MONGODB', { authDatabase: 'd'.repeat(AUTH_DATABASE_MAX + 1) }))).toEqual([
        ['authDatabase', 'Use at most 64 characters.']
      ])
    })

    it.each(['REDIS', 'POSTGRES', 'MYSQL'] as const)('is null for %s, whatever a hidden field holds', (engine) => {
      expect(account(engine, { authDatabase: 'admin' }).data?.authDatabase).toBeNull()
      expect(account(engine, { authDatabase: 'd'.repeat(AUTH_DATABASE_MAX + 1) }).success).toBe(true)
    })
  })

  describe('the host part', () => {
    it('is MySQL, trimmed, with a blank as null', () => {
      expect(account('MYSQL', { hostPattern: '  10.0.%  ' }).data?.hostPattern).toBe('10.0.%')
      expect(account('MYSQL', { hostPattern: '  ' }).data?.hostPattern).toBeNull()
    })

    it.each(['localhost', '%', '10.0.0.%', '192.168.1.5', 'db_1.example-test.org', 'fe80::1', 'a/b', 'AZaz09._:%/-'])(
      'takes %j',
      (hostPattern) => {
        expect(account('MYSQL', { hostPattern }).data?.hostPattern).toBe(hostPattern)
      }
    )

    it.each([
      ['a space inside', 'a b'],
      ['a quote', "a'b"],
      ['a double quote', 'a"b'],
      ['a semicolon', 'a;b'],
      ['a backslash', 'a\\b'],
      ['a letter that is not ASCII', 'café'],
      ['a line break inside', 'a\nb']
    ])('refuses %s', (_label, hostPattern) => {
      expect(issuesOf(account('MYSQL', { hostPattern }))).toEqual([['hostPattern', 'Use letters, digits and . : / % _ - only.']])
    })

    it('takes 255 characters and refuses 256', () => {
      expect(account('MYSQL', { hostPattern: 'h'.repeat(HOST_PATTERN_MAX) }).success).toBe(true)
      expect(issuesOf(account('MYSQL', { hostPattern: 'h'.repeat(HOST_PATTERN_MAX + 1) }))).toEqual([
        ['hostPattern', 'Use at most 255 characters.']
      ])
    })

    it.each(['MONGODB', 'REDIS', 'POSTGRES'] as const)('is null for %s, whatever a hidden field holds', (engine) => {
      expect(account(engine, { hostPattern: 'x y' }).data?.hostPattern).toBeNull()
    })
  })

  describe('the password', () => {
    it('is kept exactly as typed: no trim, a blank-only one stays', () => {
      expect(account('POSTGRES', { password: '  s p a c e  ' }).data?.password).toBe('  s p a c e  ')
      expect(account('POSTGRES', { password: '   ' }).data?.password).toBe('   ')
      expect(account('POSTGRES', { password: '' }).data?.password).toBe('')
    })

    it('takes 65536 bytes and refuses one more', () => {
      expect(account('POSTGRES', { password: 'p'.repeat(PASSWORD_MAX_BYTES) }).success).toBe(true)
      expect(issuesOf(account('POSTGRES', { password: 'p'.repeat(PASSWORD_MAX_BYTES + 1) }))).toEqual([
        ['password', 'The password is at most 64 KB.']
      ])
    })

    it('counts bytes and not characters', () => {
      expect(account('POSTGRES', { password: 'é'.repeat(PASSWORD_MAX_BYTES / 2) }).success).toBe(true)
      expect(issuesOf(account('POSTGRES', { password: 'é'.repeat(PASSWORD_MAX_BYTES / 2 + 1) }))).toEqual([
        ['password', 'The password is at most 64 KB.']
      ])
    })

    it('never puts its value in a refusal', () => {
      const text = JSON.stringify(account('POSTGRES', { password: 'FAKE-p'.repeat(20_000) }).error?.issues)

      expect(text).not.toContain('FAKE-p')
    })
  })
})

describe('passwordVariables', () => {
  it('sends null when removal is asked, whatever is typed', () => {
    expect(passwordVariables('', true)).toEqual({ password: null })
    expect(passwordVariables('typed', true)).toEqual({ password: null })
  })

  it('sends a typed password as it is', () => {
    expect(passwordVariables('typed', false)).toEqual({ password: 'typed' })
    expect(passwordVariables(' ', false)).toEqual({ password: ' ' })
  })

  it('sends no key at all when nothing is typed', () => {
    const variables = passwordVariables('', false)

    expect(variables).toEqual({})
    expect('password' in variables).toBe(false)
  })
})

describe('the account form values', () => {
  it('starts empty', () => {
    expect(EMPTY_ACCOUNT).toEqual({ username: '', authDatabase: '', hostPattern: '', password: '', notes: '' })
  })

  it('puts a saved account in the form, with no password', () => {
    expect(accountToFormInput({ username: 'app', authDatabase: 'admin', hostPattern: '%', notes: 'note' })).toEqual({
      username: 'app',
      authDatabase: 'admin',
      hostPattern: '%',
      password: '',
      notes: 'note'
    })
  })

  it('puts a blank where a field is null', () => {
    expect(accountToFormInput({ username: 'app', authDatabase: null, hostPattern: null, notes: null })).toEqual({
      username: 'app',
      authDatabase: '',
      hostPattern: '',
      password: '',
      notes: ''
    })
  })

  it('puts a blank where a field is absent', () => {
    expect(accountToFormInput({ username: 'app' })).toEqual({
      username: 'app',
      authDatabase: '',
      hostPattern: '',
      password: '',
      notes: ''
    })
  })
})

describe('the account form of Qdrant', () => {
  const refusals = (overrides: Record<string, unknown>) =>
    accountSchema('QDRANT')
      .safeParse({ username: 'ci', authDatabase: '', hostPattern: '', password: '', notes: '', ...overrides })
      .error?.issues.map(({ message }) => message)

  it('asks for a key name and speaks of an API key', () => {
    expect(refusals({ username: ' ' })).toEqual(['Enter the key name.'])
    expect(refusals({ username: 'k'.repeat(129) })).toEqual(['The key name is at most 128 characters.'])
    expect(refusals({ password: 'p'.repeat(65_537) })).toEqual(['The API key is at most 64 KB.'])
  })
})
