import { describe, expect, it } from 'vitest'

import {
  CREDENTIAL_KIND_LABEL,
  CREDENTIAL_KINDS,
  CREDENTIAL_LABEL_MAX,
  CREDENTIAL_SECRET_TOO_LONG,
  CREDENTIAL_URL_MAX,
  CREDENTIAL_USERNAME_MAX,
  credentialSchema,
  EMPTY_CREDENTIAL,
  isCredentialUrl,
  SECRET_MISSING,
  URL_MESSAGE
} from '@/domains/credentialSchema'

const typed = { ...EMPTY_CREDENTIAL, label: 'panel', secret: 'a made-up secret' }

const problemsOf = (input: Record<string, unknown>, creating = true) =>
  credentialSchema(creating)
    .safeParse({ ...typed, ...input })
    .error?.issues.map((issue) => [issue.path.join('.'), issue.message]) ?? []

describe('the kinds of a credential', () => {
  it('are these, in this order, each with its words', () => {
    expect(CREDENTIAL_KINDS.map((kind) => [kind, CREDENTIAL_KIND_LABEL[kind]])).toStrictEqual([
      ['CONTROL_PANEL', 'Control panel'],
      ['SFTP', 'SFTP'],
      ['FTP', 'FTP'],
      ['API_KEY', 'API key'],
      ['OTHER', 'Other']
    ])
  })
})

describe('the form of a new credential', () => {
  it('starts as a control panel with nothing typed', () => {
    expect(EMPTY_CREDENTIAL).toStrictEqual({
      kind: 'CONTROL_PANEL',
      label: '',
      url: '',
      username: '',
      secret: '',
      notes: ''
    })
  })

  it('hands over what is typed, trimmed but for the secret, a blank optional field as null', () => {
    const read = credentialSchema(true).parse({
      kind: 'SFTP',
      label: '  web upload ',
      url: '  ',
      username: '  ',
      secret: ' kept as typed ',
      notes: ' '
    })

    expect(read).toStrictEqual({
      kind: 'SFTP',
      label: 'web upload',
      url: null,
      username: null,
      secret: ' kept as typed ',
      notes: null
    })
  })

  it('keeps the address, the username and the notes that are there', () => {
    expect(
      credentialSchema(true).parse({ ...typed, url: ' https://panel.example.test ', username: ' root ', notes: ' a note ' })
    ).toMatchObject({ url: 'https://panel.example.test', username: 'root', notes: 'a note' })
  })

  it('asks for a label and a secret', () => {
    expect(problemsOf({ label: '  ', secret: '' })).toStrictEqual([
      ['label', 'Enter a label.'],
      ['secret', SECRET_MISSING]
    ])
  })

  it('takes a label, an address and a username of the longest, and no longer', () => {
    const address = `https://${'a'.repeat(CREDENTIAL_URL_MAX - 'https://'.length)}`

    expect(problemsOf({ label: 'l'.repeat(CREDENTIAL_LABEL_MAX), url: address })).toStrictEqual([])
    expect(problemsOf({ username: 'u'.repeat(CREDENTIAL_USERNAME_MAX) })).toStrictEqual([])
    expect(problemsOf({ label: 'l'.repeat(CREDENTIAL_LABEL_MAX + 1) })).toStrictEqual([
      ['label', 'The label is at most 100 characters.']
    ])
    expect(problemsOf({ url: `${address}a` })).toStrictEqual([['url', 'Use at most 2048 characters.']])
    expect(problemsOf({ username: 'u'.repeat(CREDENTIAL_USERNAME_MAX + 1) })).toStrictEqual([
      ['username', 'Use at most 128 characters.']
    ])
  })

  it('counts the secret in bytes', () => {
    expect(problemsOf({ secret: 'è'.repeat(32_768) })).toStrictEqual([])
    expect(problemsOf({ secret: `${'è'.repeat(32_768)}a` })).toStrictEqual([['secret', CREDENTIAL_SECRET_TOO_LONG]])
  })

  it('refuses an address that is not one of the service', () => {
    expect(problemsOf({ url: 'mailto:root@example.test' })).toStrictEqual([['url', URL_MESSAGE]])
  })
})

describe('the form of a saved credential', () => {
  it('keeps the stored secret for an empty field', () => {
    expect(problemsOf({ secret: '' }, false)).toStrictEqual([])
  })
})

describe('isCredentialUrl', () => {
  it.each([
    'http://panel.example.test',
    'HTTPS://panel.example.test:8443/login?a=1',
    'ftp://files.example.test',
    'ftps://files.example.test/pub',
    'sftp://web1.example.test:2222'
  ])('takes %s', (url) => {
    expect(isCredentialUrl(url)).toBe(true)
  })

  it.each([
    ['a user name', 'sftp://root@web1.example.test'],
    ['a password alone', 'https://:made-up@panel.example.test'],
    ['another scheme', 'file:///etc/passwd'],
    ['a scheme inside', 'see https://panel.example.test'],
    ['a scheme with another in front', 'xhttps://panel.example.test'],
    ['no slashes', 'https:panel.example.test'],
    ['no host', 'https://'],
    ['a space', 'https://panel.example.test/a b'],
    ['an impossible port', 'https://panel.example.test:99999']
  ])('refuses %s', (_label, url) => {
    expect(isCredentialUrl(url)).toBe(false)
  })
})
