import { describe, expect, it } from 'vitest'

import { SECRET_TOO_LONG, USERNAME_MESSAGE } from '@/ssh/schemas'
import { EMPTY_SYSTEM_USER, SHELL_MESSAGE, systemUserSchema, systemUserToFormInput } from '@/systemUsers/schemas'

const read = (typed: Record<string, string>) => systemUserSchema.safeParse({ ...EMPTY_SYSTEM_USER, username: 'ada', ...typed })

const issuesOf = (typed: Record<string, string>) => read(typed).error?.issues.map((issue) => [issue.path.join(), issue.message])

describe('the system user form', () => {
  it('reads the name, the shell and the notes trimmed, and the password exactly as typed', () => {
    expect(read({ username: ' www-data ', password: ' p ', shell: ' /bin/bash ', notes: ' n ' }).data).toStrictEqual({
      username: 'www-data',
      password: ' p ',
      shell: '/bin/bash',
      notes: 'n'
    })
  })

  it('reads a blank shell and blank notes as none', () => {
    expect(read({ shell: ' ', notes: '' }).data).toStrictEqual({ username: 'ada', password: '', shell: null, notes: null })
  })

  it('takes a shell of 255 characters and a password of 64 KB', () => {
    expect(read({ shell: 'a'.repeat(255), password: 'é'.repeat(32_768) }).success).toBe(true)
  })

  it.each([
    ['a name with a space', 'username', 'a b', USERNAME_MESSAGE],
    ['a shell that is too long', 'shell', 'a'.repeat(256), 'Use at most 255 characters.'],
    ['a shell with a control character', 'shell', '/bin/\u0001sh', SHELL_MESSAGE],
    ['a password over 64 KB', 'password', 'a'.repeat(65_537), SECRET_TOO_LONG]
  ])('refuses %s', (_label, name, text, message) => {
    expect(issuesOf({ [name]: text })).toStrictEqual([[name, message]])
  })

  it('puts what is saved in the fields, and never a password', () => {
    const saved = { id: 'sys-1', username: 'ada', shell: null, notes: null, passwordSecretId: 'sec-1' }

    expect(systemUserToFormInput(saved)).toStrictEqual({ username: 'ada', password: '', shell: '', notes: '' })
    expect(systemUserToFormInput({ ...saved, shell: '/bin/sh', notes: 'n' })).toStrictEqual({
      username: 'ada',
      password: '',
      shell: '/bin/sh',
      notes: 'n'
    })
  })
})
