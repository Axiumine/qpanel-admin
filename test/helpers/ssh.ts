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
  identities: [],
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
      publicIpv4: [],
      publicIpv6: [],
      publicReverseDns: [],
      privateIpv4: [],
      privateIpv6: [],
      floatingIps: [],
      model: null,
      cpuKind: null,
      cpuModel: null,
      cpuCount: null,
      cpuCores: null,
      cpuThreads: null,
      networkCards: [],
      ramGb: null,
      disks: [],
      raidGroups: [],
      gpus: [],
      monthlyPriceCents: null,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: null,
      nextRenewalOn: null,
      isoImage: null,
      sshEndpoint: null,
      sshAddresses: [],
      sshHostKeys: [],
      sshUsers: [],
      systemUsers: [],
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

/** A shared identity as `sshIdentities` answers it: a key file with nothing stored and no user, unless told otherwise. */
export const sshIdentity = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `ide-${String(number)}`,
  kind: 'KEY',
  label: `deploy-${String(number)}`,
  publicKey: null,
  certificate: null,
  location: null,
  privateKeySecretId: null,
  passphraseSecretId: null,
  pinSecretId: null,
  userCount: 0,
  ...overrides
})

/** The answer of `sshIdentities`: these, out of `total`. */
export const sshIdentityPage = (items: readonly unknown[], total = items.length) => ({
  data: { sshIdentities: { total, items } }
})

/** A shared identity as `server.sshUsers.identities` answers it. */
export const linkedIdentity = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `ide-${String(number)}`,
  kind: 'KEY',
  label: `deploy-${String(number)}`,
  location: null,
  ...overrides
})

/** Another address of a server, as `server.sshAddresses` answers it. */
export const sshAddress = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `adr-${String(number)}`,
  label: `net-${String(number)}`,
  host: `10.0.0.${String(number)}`,
  port: 22,
  ...overrides
})

/** A host key as `server.sshHostKeys` answers it. */
export const sshHostKey = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `hk-${String(number)}`,
  publicKey: `ssh-ed25519 AAAAmadeup${String(number)}`,
  keyType: 'ssh-ed25519',
  fingerprint: `SHA256:made-up-${String(number)}`,
  ...overrides
})
