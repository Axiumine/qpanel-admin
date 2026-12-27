import { describe, expect, it } from 'vitest'

import {
  addressesSchema,
  CERTIFICATE_MESSAGE,
  DELAY_MESSAGE,
  EMPTY_ADDRESS,
  type EndpointFormInput,
  endpointSchema,
  HOST_KEY_MESSAGE,
  HOST_MESSAGE,
  hostKeySchema,
  KEY_KIND_LABEL,
  KEY_KINDS,
  LOCATION_MESSAGE,
  OPEN_MESSAGE,
  PROTOCOLS,
  PUBLIC_KEY_MESSAGE,
  SECRET_TOO_LONG,
  secretVariables,
  SHELL_MESSAGE,
  SSH_ADDRESS_LABEL_MAX,
  SSH_ADDRESSES_MAX,
  SSH_DEFAULT_PORT,
  SSH_KEY_LABEL_MAX,
  SSH_KEY_LOCATION_MAX,
  SSH_PUBLIC_KEY_MAX,
  type SshKeyFormInput,
  sshKeySchema,
  sshUserSchema,
  sshWaySchema,
  USERNAME_MESSAGE
} from '@/ssh/schemas'

const PORT_MESSAGE = 'Enter a port from 1 to 65535.'
const PUBLIC_KEY = 'ssh-ed25519 AAAAmadeup+/09== ada@laptop of ada'
const CERTIFICATE = 'sk-ssh-ed25519-cert-v01@openssh.com AAAAmadeup'

const issuesOf = (result: { error?: { issues: readonly { path: PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path.join('.'), issue.message])

const EMPTY_ENDPOINT: EndpointFormInput = {
  host: 'web1',
  port: '22',
  knockSequence: [],
  knockCloseSequence: [],
  knockDelayMs: '',
  knockOpenSeconds: '',
  idJumpUser: ''
}
const endpoint = (input: Partial<EndpointFormInput> = {}) => endpointSchema.safeParse({ ...EMPTY_ENDPOINT, ...input })
const knock = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ port: String(index + 1), protocol: 'TCP' }) as const)

describe('the choices', () => {
  it('are the protocols and the kinds of the service', () => {
    expect(PROTOCOLS).toStrictEqual(['TCP', 'UDP'])
    expect(KEY_KINDS).toStrictEqual(['KEY', 'SECURITY_KEY', 'CERTIFICATE'])
    expect(KEY_KIND_LABEL).toStrictEqual({
      KEY: 'Key file',
      SECURITY_KEY: 'Security key (passkey)',
      CERTIFICATE: 'Certificate'
    })
    expect([SSH_DEFAULT_PORT, SSH_KEY_LABEL_MAX, SSH_KEY_LOCATION_MAX, SSH_PUBLIC_KEY_MAX]).toStrictEqual([22, 100, 512, 16_384])
  })
})

describe('the endpoint form', () => {
  it('reads the least an endpoint is', () => {
    expect(endpoint().data).toStrictEqual({
      host: 'web1',
      port: 22,
      knockSequence: [],
      knockCloseSequence: [],
      knockDelayMs: null,
      knockOpenSeconds: null,
      idJumpUser: null
    })
  })

  it('reads every field, trimmed, at its bounds', () => {
    expect(
      endpoint({
        host: ' WEB1.Example.Test. ',
        port: ' 65535 ',
        knockSequence: [{ port: ' 1 ', protocol: 'UDP' }],
        knockCloseSequence: [{ port: '65535', protocol: 'TCP' }],
        knockDelayMs: ' 60000 ',
        knockOpenSeconds: '86400',
        idJumpUser: 'usr-9'
      }).data
    ).toStrictEqual({
      host: 'web1.example.test',
      port: 65_535,
      knockSequence: [{ port: 1, protocol: 'UDP' }],
      knockCloseSequence: [{ port: 65_535, protocol: 'TCP' }],
      knockDelayMs: 60_000,
      knockOpenSeconds: 86_400,
      idJumpUser: 'usr-9'
    })
    expect(endpoint({ knockSequence: knock(16), knockDelayMs: '0', knockOpenSeconds: '1' }).data).toMatchObject({
      knockDelayMs: 0,
      knockOpenSeconds: 1
    })
  })

  it('reads a blank port as 22', () => {
    expect(endpoint({ port: ' ' }).data?.port).toBe(22)
  })

  it('drops the closing sequence and the times of a server that does not knock', () => {
    expect(endpoint({ knockCloseSequence: knock(1), knockDelayMs: '5', knockOpenSeconds: '5' }).data).toMatchObject({
      knockCloseSequence: [],
      knockDelayMs: null,
      knockOpenSeconds: null
    })
  })

  it.each<[string, Partial<EndpointFormInput>, string, string]>([
    ['a host with a user', { host: 'root@web1' }, 'host', HOST_MESSAGE],
    ['no host', { host: ' ' }, 'host', HOST_MESSAGE],
    ['port 0', { port: '0' }, 'port', PORT_MESSAGE],
    ['port 65536', { port: '65536' }, 'port', PORT_MESSAGE],
    ['an empty knock port', { knockSequence: [{ port: '', protocol: 'TCP' }] }, 'knockSequence.0.port', PORT_MESSAGE],
    [
      'a closing port that is no number',
      { knockSequence: knock(1), knockCloseSequence: [{ port: 'x', protocol: 'TCP' }] },
      'knockCloseSequence.0.port',
      PORT_MESSAGE
    ],
    ['a pause over a minute', { knockSequence: knock(1), knockDelayMs: '60001' }, 'knockDelayMs', DELAY_MESSAGE],
    ['an open time of 0', { knockSequence: knock(1), knockOpenSeconds: '0' }, 'knockOpenSeconds', OPEN_MESSAGE],
    ['an open time over a day', { knockSequence: knock(1), knockOpenSeconds: '86401' }, 'knockOpenSeconds', OPEN_MESSAGE]
  ])('refuses %s', (_label, input, path, message) => {
    expect(issuesOf(endpoint(input))).toStrictEqual([[path, message]])
  })

  it('refuses a seventeenth knock port, in either sequence', () => {
    expect(endpoint({ knockSequence: knock(17) }).success).toBe(false)
    expect(endpoint({ knockSequence: knock(1), knockCloseSequence: knock(17) }).success).toBe(false)
    expect(endpoint({ knockSequence: knock(1), knockCloseSequence: knock(16) }).success).toBe(true)
  })

  it('says what its sentences are', () => {
    expect(HOST_MESSAGE).toBe('Enter a host name or an IP address, with no user, port or scheme.')
    expect(DELAY_MESSAGE).toBe('Enter milliseconds from 0 to 60000, or leave it empty.')
    expect(OPEN_MESSAGE).toBe('Enter seconds from 1 to 86400, or leave it empty.')
    expect(USERNAME_MESSAGE).toBe('Use letters, digits and . - _ @ \\ $, starting with a letter, a digit or _ (at most 128).')
    expect(PUBLIC_KEY_MESSAGE).toBe('Paste one public key line, as in a .pub file.')
    expect(CERTIFICATE_MESSAGE).toBe('Paste one certificate line, as in a -cert.pub file.')
    expect(LOCATION_MESSAGE).toBe('One line with no quote, not starting with -.')
    expect(SECRET_TOO_LONG).toBe('This is at most 64 KB.')
  })
})

describe('the user form', () => {
  const user = (username: string, typed: Record<string, string> = {}) =>
    sshUserSchema.safeParse({ username, password: '', shell: '', notes: '', ...typed })

  it('reads the name trimmed, and nothing of the ways to log in, which are not fields of it', () => {
    expect(user(' CORP\\ada$ ', { otp: 'o' }).data).toStrictEqual({
      username: 'CORP\\ada$',
      password: '',
      shell: null,
      notes: null
    })
  })

  it('reads the shell and the notes trimmed, and the password exactly as typed', () => {
    expect(user('ada', { password: ' p ', shell: ' /bin/bash ', notes: ' n ' }).data).toStrictEqual({
      username: 'ada',
      password: ' p ',
      shell: '/bin/bash',
      notes: 'n'
    })
  })

  it.each([
    ['a shell that is too long', 'shell', 'a'.repeat(256), 'Use at most 255 characters.'],
    ['a shell with a control character', 'shell', '/bin/\u0001sh', SHELL_MESSAGE],
    ['a password over 64 KB', 'password', 'a'.repeat(65_537), SECRET_TOO_LONG]
  ])('refuses %s', (_label, name, text, message) => {
    expect(issuesOf(user('ada', { [name]: text }))).toStrictEqual([[name, message]])
  })

  it.each(['', '-a', 'a b', 'a'.repeat(129)])('refuses the name %j', (username) => {
    expect(issuesOf(user(username))).toStrictEqual([['username', USERNAME_MESSAGE]])
  })
})

describe('what is typed for a way to log in', () => {
  const way = (input: Record<string, string> = {}) => sshWaySchema.safeParse({ password: '', otp: '', notes: '', ...input })

  it('reads the note trimmed, and the secrets as typed', () => {
    expect(way({ password: ' p ', otp: ' o ', notes: ' n ' }).data).toStrictEqual({ password: ' p ', otp: ' o ', notes: 'n' })
    expect(way({ notes: '  ' }).data).toStrictEqual({ password: '', otp: '', notes: null })
  })

  it('takes a secret of 64 KB, counted in bytes', () => {
    expect(way({ password: 'é'.repeat(32_768), otp: 'o'.repeat(65_536) }).success).toBe(true)
    expect(issuesOf(way({ password: `${'é'.repeat(32_768)}a` }))).toStrictEqual([['password', SECRET_TOO_LONG]])
    expect(issuesOf(way({ otp: 'o'.repeat(65_537) }))).toStrictEqual([['otp', SECRET_TOO_LONG]])
  })

  it('takes a note at its cap, and refuses a longer one', () => {
    expect(way({ notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(way({ notes: 'n'.repeat(10_001) }))).toStrictEqual([['notes', 'Use at most 10000 characters.']])
  })
})

describe('the key form', () => {
  const EMPTY_KEY: SshKeyFormInput = {
    kind: 'KEY',
    label: 'laptop',
    publicKey: '',
    certificate: '',
    location: '',
    privateKey: '',
    passphrase: '',
    pin: ''
  }
  const key = (input: Partial<SshKeyFormInput> = {}) => sshKeySchema.safeParse({ ...EMPTY_KEY, ...input })

  it('reads a blank text as none', () => {
    expect(key().data).toStrictEqual({ ...EMPTY_KEY, publicKey: null, certificate: null, location: null })
  })

  it('reads the texts trimmed and the secrets as typed', () => {
    expect(
      key({
        kind: 'CERTIFICATE',
        label: ' l ',
        publicKey: ` ${PUBLIC_KEY}\n`,
        certificate: ` ${CERTIFICATE} `,
        location: ' C:\\keys\\my key ',
        privateKey: ' line\nline ',
        passphrase: ' p ',
        pin: ' 1 '
      }).data
    ).toStrictEqual({
      kind: 'CERTIFICATE',
      label: 'l',
      publicKey: PUBLIC_KEY,
      certificate: CERTIFICATE,
      location: 'C:\\keys\\my key',
      privateKey: ' line\nline ',
      passphrase: ' p ',
      pin: ' 1 '
    })
  })

  it('takes every length at its cap', () => {
    const line = `ssh-ed25519 ${'A'.repeat(SSH_PUBLIC_KEY_MAX - 'ssh-ed25519 '.length)}`

    expect(key({ label: 'l'.repeat(100), publicKey: line, location: 'p'.repeat(512) }).success).toBe(true)
    expect(issuesOf(key({ label: 'l'.repeat(101) }))).toStrictEqual([['label', 'The label is at most 100 characters.']])
    expect(issuesOf(key({ publicKey: `${line}A` }))).toStrictEqual([['publicKey', 'Use at most 16384 characters.']])
    expect(issuesOf(key({ location: 'p'.repeat(513) }))).toStrictEqual([['location', 'Use at most 512 characters.']])
  })

  it.each<[string, Partial<SshKeyFormInput>, string, string]>([
    ['no label', { label: ' ' }, 'label', 'Enter a label.'],
    ['a public key of one word', { publicKey: 'ssh-ed25519' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['a private key as the public one', { publicKey: '-----BEGIN MADE UP-----' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['two lines', { publicKey: 'ssh-ed25519 AAAA\nssh-ed25519 BBBB' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['a comment with a tab', { publicKey: 'ssh-ed25519 AAAA a\tb' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['text before the type', { publicKey: 'restrict,pty ssh-ed25519 AAAA' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['three padding signs', { publicKey: 'ssh-ed25519 AAAA===' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['base64 with another character', { publicKey: 'ssh-ed25519 AAAAA-A' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['base64 that opens no key', { publicKey: 'ssh-ed25519 BBBBAAAA' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    ['a type that opens with a dash', { publicKey: '-ssh AAAA' }, 'publicKey', PUBLIC_KEY_MESSAGE],
    [
      'a private key flattened into one line',
      { publicKey: '---- BEGIN MADE UP ---- bWFkZSB1cA== ---- END ----' },
      'publicKey',
      PUBLIC_KEY_MESSAGE
    ],
    ['a certificate that is a plain key', { certificate: PUBLIC_KEY }, 'certificate', CERTIFICATE_MESSAGE],
    [
      'a certificate with the mark in its comment',
      { certificate: `ssh-ed25519 AAAA ${CERTIFICATE}` },
      'certificate',
      CERTIFICATE_MESSAGE
    ],
    ['a certificate of one word', { certificate: 'x-cert-v01@openssh.com' }, 'certificate', CERTIFICATE_MESSAGE],
    ['a location that reads as an option', { location: '-oX=y' }, 'location', LOCATION_MESSAGE],
    ['a location starting with a quote', { location: '"a' }, 'location', LOCATION_MESSAGE],
    ['a location with a quote', { location: 'a"b' }, 'location', LOCATION_MESSAGE],
    ['a location of two lines', { location: 'a\nb' }, 'location', LOCATION_MESSAGE],
    ['a blank private key', { privateKey: ' \n ' }, 'privateKey', 'The private key is blank.'],
    ['a private key over 64 KB', { privateKey: 'k'.repeat(65_537) }, 'privateKey', SECRET_TOO_LONG],
    ['a passphrase over 64 KB', { passphrase: 'k'.repeat(65_537) }, 'passphrase', SECRET_TOO_LONG],
    ['a PIN over 64 KB', { pin: 'k'.repeat(65_537) }, 'pin', SECRET_TOO_LONG]
  ])('refuses %s', (_label, input, path, message) => {
    expect(issuesOf(key(input))).toStrictEqual([[path, message]])
  })
})

describe('secretVariables', () => {
  it('sends a typed value, nothing for an empty field, and null for a removal whatever the field holds', () => {
    expect(secretVariables('password', ' p ', false)).toStrictEqual({ password: ' p ' })
    expect(secretVariables('password', '', false)).toStrictEqual({})
    expect(secretVariables('otp', 'typed', true)).toStrictEqual({ otp: null })
    expect(secretVariables('pin', '', true)).toStrictEqual({ pin: null })
  })
})

describe('the form of the other addresses', () => {
  const problemsOf = (addresses: unknown[]) =>
    addressesSchema.safeParse({ addresses }).error?.issues.map((issue) => [issue.path.join('.'), issue.message]) ?? []
  const row = (overrides: Record<string, unknown> = {}) => ({ label: 'lan', host: '10.0.0.5', port: '', ...overrides })

  it('reads each address as the service takes it, port 22 for an empty one', () => {
    expect(
      addressesSchema.parse({ addresses: [row({ label: ' vpn ', host: ' VPN.Example.test. ' }), row({ port: ' 2222 ' })] })
    ).toStrictEqual({
      addresses: [
        { label: 'vpn', host: 'vpn.example.test', port: 22 },
        { label: 'lan', host: '10.0.0.5', port: 2222 }
      ]
    })
  })

  it('adds a row with every field empty', () => {
    expect(EMPTY_ADDRESS).toStrictEqual({ label: '', host: '', port: '' })
  })

  it('takes an empty list and at most eight addresses', () => {
    expect(problemsOf([])).toStrictEqual([])
    expect(problemsOf(Array.from({ length: SSH_ADDRESSES_MAX }, () => row()))).toStrictEqual([])
    expect(problemsOf(Array.from({ length: SSH_ADDRESSES_MAX + 1 }, () => row()))).toHaveLength(1)
  })

  it('says what is wrong field by field', () => {
    expect(problemsOf([row({ label: ' ', host: 'https://x', port: '0' })])).toStrictEqual([
      ['addresses.0.label', 'Enter a label.'],
      ['addresses.0.host', HOST_MESSAGE],
      ['addresses.0.port', 'Enter a port from 1 to 65535.']
    ])
    expect(problemsOf([row({ label: 'l'.repeat(SSH_ADDRESS_LABEL_MAX) })])).toStrictEqual([])
    expect(problemsOf([row({ label: 'l'.repeat(SSH_ADDRESS_LABEL_MAX + 1) })])).toStrictEqual([
      ['addresses.0.label', 'The label is at most 100 characters.']
    ])
  })
})

describe('the form of a host key', () => {
  const problemsOf = (publicKey: string) =>
    hostKeySchema.safeParse({ publicKey }).error?.issues.map((issue) => issue.message) ?? []

  it('takes one public key line, trimmed, with or without a comment', () => {
    expect(hostKeySchema.parse({ publicKey: '  ssh-ed25519 AAAAmadeup root@web1 \n' })).toStrictEqual({
      publicKey: 'ssh-ed25519 AAAAmadeup root@web1'
    })
    expect(problemsOf('ecdsa-sha2-nistp256 AAAAmadeup')).toStrictEqual([])
  })

  it.each([
    ['nothing', ''],
    ['a line of known_hosts', 'web1.example.test ssh-ed25519 AAAAmadeup'],
    ['two lines', 'ssh-ed25519 AAAAmadeup\nssh-rsa AAAAmadeup'],
    ['a private key', '-----BEGIN MADE UP-----']
  ])('refuses %s', (_label, publicKey) => {
    expect(problemsOf(publicKey)).toStrictEqual([HOST_KEY_MESSAGE])
  })

  it('takes a line of the longest, and no longer', () => {
    const start = 'ssh-ed25519 AAAA '
    const longest = `${start}${'c'.repeat(SSH_PUBLIC_KEY_MAX - start.length)}`

    expect(problemsOf(longest)).toStrictEqual([])
    expect(problemsOf(`${longest}c`)).toStrictEqual(['Use at most 16384 characters.'])
  })
})

describe('the length of a host key', () => {
  /** A key line whose type and base64 are `length` characters, with the space between them. */
  const line = (length: number) => `ssh-ed25519 AAAA${'A'.repeat(length - 'ssh-ed25519 AAAA'.length)}`
  const said = (publicKey: string) => hostKeySchema.safeParse({ publicKey }).error?.issues.map((issue) => issue.message)

  it('takes 2048 characters, however long the comment is', () => {
    expect(said(`${line(2048)} root@web-1 ${'c'.repeat(3000)}`)).toBeUndefined()
  })

  it('refuses one more, naming the limit', () => {
    expect(said(line(2049))).toStrictEqual(['The key, without its comment, is at most 2048 characters.'])
  })
})
