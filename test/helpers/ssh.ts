/** A knock port as the service answers it. */
export const knockPort = (port: number, protocol: 'TCP' | 'UDP' = 'TCP') => ({ port, protocol })

/** An SSH endpoint as `server.sshEndpoint` answers it: direct, with no knock, unless told otherwise. */
export const sshEndpoint = (overrides: Record<string, unknown> = {}) => ({
  host: 'web1.example.test',
  port: 22,
  knockSequence: [],
  knockCloseSequence: [],
  knockDelayMs: null,
  knockOpenSeconds: null,
  idJumpUser: null,
  jumps: [],
  ...overrides
})

/** A host passed through. */
export const sshHop = (overrides: Record<string, unknown> = {}) => ({
  idServer: 'srv-9',
  serverName: 'bastion',
  idUser: 'usr-9',
  username: 'jump',
  host: 'bastion.example.test',
  port: 2200,
  keyLocations: [],
  knockSequence: [],
  knockCloseSequence: [],
  knockDelayMs: null,
  ...overrides
})

/** A key of an SSH user: a key file with nothing stored, unless told otherwise. */
export const sshKey = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `key-${String(number)}`,
  kind: 'KEY',
  label: `laptop-${String(number)}`,
  publicKey: null,
  certificate: null,
  location: null,
  privateKeySecretId: null,
  passphraseSecretId: null,
  pinSecretId: null,
  ...overrides
})

/** A way to log in as `server.sshUsers.logins` answers it: a public key alone, with nothing stored and no note, unless told otherwise. */
export const sshLogin = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `way-${String(number)}`,
  methods: ['PUBLICKEY'],
  passwordSecretId: null,
  otpSecretId: null,
  notes: null,
  ...overrides
})

/** An SSH user who logs in with a public key, with nothing stored and no key, unless told otherwise. */
export const sshUser = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `usr-${String(number)}`,
  username: `user-${String(number)}`,
  logins: [sshLogin(1)],
  keys: [],
  ...overrides
})

/** The answer of `server` for the server page: `server-1` of `dc-1`, with no endpoint and no user, unless told otherwise. */
export const sshServer = (overrides: Record<string, unknown> = {}) => ({
  data: {
    server: {
      id: 'srv-1',
      idDatacenter: 'dc-1',
      datacenterName: 'Falkenstein',
      name: 'server-1',
      notes: null,
      sshEndpoint: null,
      sshUsers: [],
      ...overrides
    }
  }
})

/** The answer of `sshJumpUsers`. */
export const sshJumpUsers = (users: readonly unknown[] = [jumpUser(9), jumpUser(10)]) => ({ data: { sshJumpUsers: users } })

export const jumpUser = (number: number) => ({
  idUser: `usr-${String(number)}`,
  username: `jump-${String(number)}`,
  serverName: `bastion-${String(number)}`,
  datacenterName: 'Helsinki'
})
