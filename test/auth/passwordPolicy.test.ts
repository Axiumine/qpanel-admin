import { describe, expect, it } from 'vitest'

import { checkPassword, PASSWORD_MAX_BYTES, PASSWORD_MIN_CLASSES, PASSWORD_MIN_LENGTH } from '@/auth/passwordPolicy'

const EMAIL = 'administrator@example.test'

describe('checkPassword', () => {
  it('has the same limits as the services', () => {
    expect([PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES, PASSWORD_MIN_CLASSES]).toEqual([12, 72, 3])
  })

  it('takes a password that keeps every rule', () => {
    expect(checkPassword('Correct-Horse-9', EMAIL)).toBeNull()
    expect(checkPassword('Correct-Horse-9', null)).toBeNull()
  })

  it('refuses fewer than 12 characters, and takes exactly 12', () => {
    expect(checkPassword('Abcdefghi1!', EMAIL)).toBe('The password must be at least 12 characters long.')
    expect(checkPassword('Abcdefghij1!', EMAIL)).toBeNull()
  })

  it('counts characters, not UTF-16 units', () => {
    expect(checkPassword('A1!😀😀😀😀😀😀😀😀', EMAIL)).toBe('The password must be at least 12 characters long.')
    expect(checkPassword('A1!😀😀😀😀😀😀😀😀😀', EMAIL)).toBeNull()
  })

  it('takes exactly 72 bytes and refuses 73', () => {
    expect(checkPassword('Aa1!' + 'x'.repeat(68), EMAIL)).toBeNull()
    expect(checkPassword('Aa1!' + 'x'.repeat(69), EMAIL)).toBe(
      'The password must be at most 72 bytes long (about 72 letters and digits).'
    )
  })

  it('counts bytes, not characters: 40 two-byte letters are 80 bytes', () => {
    expect(checkPassword('Aa1' + 'é'.repeat(40), EMAIL)).toBe(
      'The password must be at most 72 bytes long (about 72 letters and digits).'
    )
  })

  it.each([
    ['only lower-case letters', 'abcdefghijklmnop'],
    ['only digits', '123456789012345'],
    ['lower-case letters and digits', 'abcdefgh12345678'],
    ['upper-case and lower-case letters', 'AbcdefghIJKLmnop'],
    ['upper-case letters and digits', 'ABCDEFGH12345678']
  ])('refuses %s: two classes are not enough', (_label, password) => {
    expect(checkPassword(password, EMAIL)).toBe(
      'The password must mix at least three of: lower-case letters, upper-case letters, digits and symbols.'
    )
  })

  it.each([
    ['a symbol', 'abcdefGHIJKL-'],
    ['a space', 'abcdefGHIJKL '],
    ['a digit', 'abcdefGHIJKL1']
  ])('takes lower-case, upper-case and %s', (_label, password) => {
    expect(checkPassword(password, EMAIL)).toBeNull()
  })

  it('says the first rule that is broken, and only that one', () => {
    expect(checkPassword('abc', EMAIL)).toBe('The password must be at least 12 characters long.')
    expect(checkPassword('a'.repeat(80), EMAIL)).toBe(
      'The password must be at most 72 bytes long (about 72 letters and digits).'
    )
  })

  describe('the name part of the email', () => {
    const REFUSED = 'The password must not contain the name part of your email address.'

    it('refuses a password that contains it, in any case', () => {
      expect(checkPassword('My-administrator-9', EMAIL)).toBe(REFUSED)
      expect(checkPassword('My-ADMINISTRATOR-9', EMAIL)).toBe(REFUSED)
    })

    it('does not look at the domain', () => {
      expect(checkPassword('My-example-test-9', EMAIL)).toBeNull()
    })

    it('looks at names of four characters and more only', () => {
      expect(checkPassword('My-abcd-Password9', 'abcd@example.test')).toBe(REFUSED)
      expect(checkPassword('My-abc-Password9', 'abc@example.test')).toBeNull()
    })

    // The email is not known after a session restore, until `me` answers: the service enforces the rule then.
    it('is left to the service when the email is not known', () => {
      expect(checkPassword('My-administrator-9', null)).toBeNull()
    })
  })
})
