/** An obviously fake password: the only plaintext any test of the reveal may use. */
export const FAKE_PASSWORD = 'FAKE-not-a-real-password'

/** A node as `dbInstance` answers it. */
export const node = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `node-${String(number)}`,
  idDatacenter: `dc-${String(number)}`,
  datacenterName: `Datacenter ${String(number)}`,
  host: `db${String(number)}.example.test`,
  port: 5432,
  nodeRole: null,
  ...overrides
})

/** A management account as `dbInstance` answers it: a password is stored, under the secret `sec-<n>`. */
export const account = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `acc-${String(number)}`,
  idDbInstance: 'ins-1',
  username: `user${String(number)}`,
  authDatabase: null,
  hostPattern: null,
  roles: [],
  hasPassword: true,
  secretId: `sec-${String(number)}`,
  knownRoles: [],
  unknownRoles: [],
  notes: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  updatedAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** An instance as `dbInstances` answers it (the list's columns). */
export const instance = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `ins-${String(number)}`,
  engine: 'POSTGRES',
  name: `Instance ${String(number)}`,
  version: '16.4',
  topology: 'STANDALONE',
  environment: null,
  nodes: [{ id: `node-${String(number)}` }],
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `dbInstances`: a page of rows and how many match in all. */
export const instancesPage = (items: readonly unknown[], total = items.length) => ({
  data: { dbInstances: { total, items } }
})

/** `n` instances numbered from `first`. */
export const instanceRows = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => instance(first + index))

/** The answer of `dbInstance`: one instance with every field, one node and no account. */
export const instanceDetail = (number: number, overrides: Record<string, unknown> = {}) => ({
  data: {
    dbInstance: {
      id: `ins-${String(number)}`,
      engine: 'POSTGRES',
      name: `Instance ${String(number)}`,
      version: '16.4',
      topology: 'STANDALONE',
      replicaSetName: null,
      environment: null,
      tls: false,
      srvHost: null,
      params: {},
      notes: null,
      createdAt: '2026-11-28T09:30:00.000Z',
      updatedAt: '2026-11-29T10:00:00.000Z',
      nodes: [node(1)],
      accounts: [],
      ...overrides
    }
  }
})
