import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_CLASSES,
  PASSWORD_MIN_LENGTH
} from '@thedoctorweb_agency/qpanel-common/auth/credentials'
import { describe, expect, it } from 'vitest'

import { changeEmailSchema, createChangePasswordSchema, loginSchema, setupSchema } from '@/auth/schemas'

const messagesOf = (result: { success: boolean; error?: { issues: readonly { message: string; path: PropertyKey[] }[] } }) =>
  (result.error?.issues ?? []).map((issue) => `${issue.path.join('.')}: ${issue.message}`)

describe('loginSchema', () => {
  const valid = { email: 'admin@example.test', password: 'x', rememberMe: false }

  it('accepts a filled-in form', () => {
    expect(loginSchema.safeParse(valid).success).toBe(true)
  })

  it('hands over the email trimmed and lower-case, the form the service looks it up in', () => {
    expect(loginSchema.parse({ ...valid, email: '  Admin@Example.TEST  ' }).email).toBe('admin@example.test')
  })

  it('does not touch the password', () => {
    expect(loginSchema.parse({ ...valid, password: '  Pass Word  ' }).password).toBe('  Pass Word  ')
  })

  it('keeps the remember-me choice', () => {
    expect(loginSchema.parse({ ...valid, rememberMe: true }).rememberMe).toBe(true)
  })

  it('asks for the email when it is empty or blank', () => {
    expect(messagesOf(loginSchema.safeParse({ ...valid, email: '' }))).toEqual(['email: Enter your email address.'])
    expect(messagesOf(loginSchema.safeParse({ ...valid, email: '   ' }))).toEqual(['email: Enter your email address.'])
  })

  it('asks for the password when it is empty', () => {
    expect(messagesOf(loginSchema.safeParse({ ...valid, password: '' }))).toEqual(['password: Enter your password.'])
  })

  // The login form does not judge what an email looks like, or how strong a password is: only the service can say
  // whether the pair is right, and it says it in one sentence.
  it('judges nothing but the presence of the fields', () => {
    expect(loginSchema.safeParse({ ...valid, email: 'not an email', password: 'a' }).success).toBe(true)
  })

  it('asks for both when both are empty', () => {
    expect(messagesOf(loginSchema.safeParse({ ...valid, email: '', password: '' }))).toEqual([
      'email: Enter your email address.',
      'password: Enter your password.'
    ])
  })
})

describe('setupSchema', () => {
  const valid = {
    email: 'admin@example.test',
    password: 'Correct-Horse-9',
    confirmPassword: 'Correct-Horse-9',
    setupToken: 'a made-up token'
  }

  it('accepts a filled-in form', () => {
    expect(setupSchema.safeParse(valid).success).toBe(true)
  })

  it('hands over the email trimmed and lower-case, and the token trimmed', () => {
    const parsed = setupSchema.parse({ ...valid, email: ' Admin@Example.TEST ', setupToken: '  a made-up token\n' })

    expect(parsed.email).toBe('admin@example.test')
    expect(parsed.setupToken).toBe('a made-up token')
  })

  it('does not touch the password', () => {
    const password = ' Correct-Horse-9 '

    expect(setupSchema.parse({ ...valid, password, confirmPassword: password }).password).toBe(password)
  })

  describe('the email', () => {
    it.each([
      '',
      'admin',
      'admin@',
      '@example.test',
      'admin@example',
      'admin@@example.test',
      'ad min@example.test',
      'admin@exa mple.test',
      'admin@example.test extra'
    ])('refuses %j', (email) => {
      expect(messagesOf(setupSchema.safeParse({ ...valid, email }))).toEqual(['email: Enter a valid email address.'])
    })

    it.each(['a@b.c', 'first.last+tag@sub.example.test'])('accepts %j', (email) => {
      expect(setupSchema.safeParse({ ...valid, email }).success).toBe(true)
    })

    it('refuses an address longer than 254 characters, and takes one of exactly 254', () => {
      const address = (length: number) => `${'a'.repeat(length - '@b.cd'.length)}@b.cd`

      expect(address(254)).toHaveLength(254)
      expect(setupSchema.safeParse({ ...valid, email: address(254) }).success).toBe(true)
      expect(messagesOf(setupSchema.safeParse({ ...valid, email: address(255) }))).toEqual([
        'email: Enter a valid email address.'
      ])
    })
  })

  describe('the password', () => {
    const message = (password: string) => messagesOf(setupSchema.safeParse({ ...valid, password, confirmPassword: password }))

    it('has the same limits as the service', () => {
      expect([PASSWORD_MIN_LENGTH, PASSWORD_MAX_BYTES, PASSWORD_MIN_CLASSES]).toEqual([12, 72, 3])
    })

    it('refuses fewer than 12 characters, and takes exactly 12', () => {
      expect(message('Abcdefghi1!')).toEqual(['password: The password must be at least 12 characters long.'])
      expect(message('Abcdefghij1!')).toEqual([])
    })

    it('counts characters, not UTF-16 units', () => {
      // Eleven code points, twenty-two UTF-16 units: too short, however it is measured by length.
      expect(message('A1!😀😀😀😀😀😀😀😀')).toEqual(['password: The password must be at least 12 characters long.'])
      // Twelve code points, twenty-four units, 4 bytes each for the emoji: 3 + 36 = 39 bytes.
      expect(message('A1!😀😀😀😀😀😀😀😀😀')).toEqual([])
    })

    it('takes exactly 72 bytes and refuses 73', () => {
      const base = 'Aa1!'
      expect(message(base + 'x'.repeat(72 - base.length))).toEqual([])
      expect(message(base + 'x'.repeat(73 - base.length))).toEqual([
        'password: The password must be at most 72 bytes long (about 72 letters and digits).'
      ])
    })

    it('counts bytes, not characters: 40 two-byte letters are 80 bytes', () => {
      expect(message('Aa1' + 'é'.repeat(40))).toEqual([
        'password: The password must be at most 72 bytes long (about 72 letters and digits).'
      ])
    })

    it.each([
      ['only lower-case letters', 'abcdefghijklmnop'],
      ['only digits', '123456789012345'],
      ['lower-case letters and digits', 'abcdefgh12345678'],
      ['upper-case and lower-case letters', 'AbcdefghIJKLmnop'],
      ['upper-case letters and digits', 'ABCDEFGH12345678']
    ])('refuses %s: two classes are not enough', (_label, password) => {
      expect(message(password)).toEqual([
        'password: The password must mix at least three of: lower-case letters, upper-case letters, digits and symbols.'
      ])
    })

    it.each([
      ['lower, upper, digit', 'Abcdefghijkl1'],
      ['lower, upper, symbol', 'Abcdefghijkl!'],
      ['lower, digit, symbol', 'abcdefghijk1!'],
      ['upper, digit, symbol', 'ABCDEFGHIJK1!'],
      ['all four', 'Abcdefghijk1!'],
      ['a space as the symbol', 'Abcdefghij k1']
    ])('accepts %s', (_label, password) => {
      expect(message(password)).toEqual([])
    })

    it('tells the first rule that fails, one at a time', () => {
      // Too short AND two classes: the length is said, the classes wait.
      expect(message('abc')).toEqual(['password: The password must be at least 12 characters long.'])
    })

    it('tells the length ceiling before the classes', () => {
      // Too long AND one class: the bytes are said, the classes wait.
      expect(message('x'.repeat(80))).toEqual([
        'password: The password must be at most 72 bytes long (about 72 letters and digits).'
      ])
    })

    it('does not take an empty password', () => {
      expect(message('')).toEqual([
        'password: The password must be at least 12 characters long.',
        'confirmPassword: Repeat the password.'
      ])
    })
  })

  describe('the repeated password', () => {
    it('is required', () => {
      expect(messagesOf(setupSchema.safeParse({ ...valid, confirmPassword: '' }))).toContain(
        'confirmPassword: Repeat the password.'
      )
    })

    it.each([
      ['another password', 'Correct-Horse-8'],
      ['the same with a space after it', 'Correct-Horse-9 '],
      ['the same in other letters', 'correct-horse-9']
    ])('must be the same: %s is refused', (_label, confirmPassword) => {
      expect(messagesOf(setupSchema.safeParse({ ...valid, confirmPassword }))).toEqual([
        'confirmPassword: The two passwords are not the same.'
      ])
    })
  })

  describe('the setup token', () => {
    it.each(['', '   ', '\n'])('is required: %j', (setupToken) => {
      expect(messagesOf(setupSchema.safeParse({ ...valid, setupToken }))).toEqual(['setupToken: Enter the setup token.'])
    })
  })

  it('reports every field that is wrong, in the order of the form', () => {
    expect(messagesOf(setupSchema.safeParse({ email: '', password: '', confirmPassword: '', setupToken: '' }))).toEqual([
      'email: Enter a valid email address.',
      'password: The password must be at least 12 characters long.',
      'confirmPassword: Repeat the password.',
      'setupToken: Enter the setup token.'
    ])
  })
})

describe('createChangePasswordSchema', () => {
  const valid = { currentPassword: 'the old one', newPassword: 'Correct-Horse-9', confirmPassword: 'Correct-Horse-9' }
  const schema = createChangePasswordSchema('administrator@example.test')

  it('accepts a filled-in form, and hands the passwords over untouched', () => {
    const padded = { currentPassword: ' the old one ', newPassword: ' Correct-Horse-9 ', confirmPassword: ' Correct-Horse-9 ' }

    expect(schema.safeParse(valid).success).toBe(true)
    expect(schema.parse(padded)).toEqual(padded)
  })

  it('asks for each field that is empty', () => {
    expect(messagesOf(schema.safeParse({ currentPassword: '', newPassword: '', confirmPassword: '' }))).toEqual([
      'currentPassword: Enter your current password.',
      'newPassword: The password must be at least 12 characters long.',
      'confirmPassword: Repeat the new password.'
    ])
  })

  it('holds the new password to the policy, and says the first rule it breaks', () => {
    const result = schema.safeParse({ ...valid, newPassword: 'short', confirmPassword: 'short' })

    expect(messagesOf(result)).toEqual(['newPassword: The password must be at least 12 characters long.'])
  })

  it('holds the new password to the name part of the email when the email is known', () => {
    const password = 'My-administrator-9'

    expect(messagesOf(schema.safeParse({ ...valid, newPassword: password, confirmPassword: password }))).toEqual([
      'newPassword: The password must not contain the name part of your email address.'
    ])
  })

  it('leaves the name part to the service when the email is not known', () => {
    const password = 'My-administrator-9'

    expect(
      createChangePasswordSchema(null).safeParse({ ...valid, newPassword: password, confirmPassword: password }).success
    ).toBe(true)
  })

  it('says when the two new passwords differ, on the repeat', () => {
    expect(messagesOf(schema.safeParse({ ...valid, confirmPassword: 'Correct-Horse-8' }))).toEqual([
      'confirmPassword: The two new passwords are not the same.'
    ])
  })

  it('does not take a repeat that differs only by a space', () => {
    expect(messagesOf(schema.safeParse({ ...valid, confirmPassword: 'Correct-Horse-9 ' }))).toEqual([
      'confirmPassword: The two new passwords are not the same.'
    ])
  })
})

describe('changeEmailSchema', () => {
  const valid = { newEmail: 'new@example.test', currentPassword: 'the old one' }

  it('accepts a filled-in form', () => {
    expect(changeEmailSchema.safeParse(valid).success).toBe(true)
  })

  it('hands over the address trimmed and lower-case, the form the service keeps it in, and the password untouched', () => {
    expect(changeEmailSchema.parse({ newEmail: '  New@Example.TEST ', currentPassword: ' the old one ' })).toEqual({
      newEmail: 'new@example.test',
      currentPassword: ' the old one '
    })
  })

  it.each(['', 'new', 'new@', '@example.test', 'new@example', 'ne w@example.test'])('refuses the address %j', (newEmail) => {
    expect(messagesOf(changeEmailSchema.safeParse({ ...valid, newEmail }))).toEqual(['newEmail: Enter a valid email address.'])
  })

  it('refuses an address longer than 254 characters, and takes one of exactly 254', () => {
    const address = (length: number) => `${'a'.repeat(length - '@b.cd'.length)}@b.cd`

    expect(changeEmailSchema.safeParse({ ...valid, newEmail: address(254) }).success).toBe(true)
    expect(messagesOf(changeEmailSchema.safeParse({ ...valid, newEmail: address(255) }))).toEqual([
      'newEmail: Enter a valid email address.'
    ])
  })

  it('asks for the password when it is empty', () => {
    expect(messagesOf(changeEmailSchema.safeParse({ ...valid, currentPassword: '' }))).toEqual([
      'currentPassword: Enter your current password.'
    ])
  })
})
