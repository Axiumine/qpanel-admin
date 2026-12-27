/** An obviously fake password: the only plaintext any test of the reveal may use. */
export const FAKE_PASSWORD = 'FAKE-not-a-real-password'

/**
 * A node as `dbInstance` answers it: node `n` runs on server `srv-n` and has one address, written for it. `host` and `port` say
 * what that address is.
 */
export const node = (number: number, overrides: Record<string, unknown> = {}) => {
  const { host = `db${String(number)}.example.test`, port = 5432, ...others } = overrides

  return {
    id: `node-${String(number)}`,
    idDatacenter: `dc-${String(number)}`,
    datacenterName: `Datacenter ${String(number)}`,
    idServer: `srv-${String(number)}`,
    serverName: `server-${String(number)}`,
    addresses: [{ host, port, customHost: host, customPort: port }],
    nodeRole: null,
    ...others
  }
}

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
  environments: ['PRODUCTION'],
  nodes: [{ id: `node-${String(number)}`, idDatacenter: 'dc-1', datacenterName: 'Hetzner FSN1' }],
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

/** The answer of `dbInstance`: one instance with every field, one node, no account and no application database. */
export const instanceDetail = (number: number, overrides: Record<string, unknown> = {}) => ({
  data: {
    dbInstance: {
      id: `ins-${String(number)}`,
      engine: 'POSTGRES',
      name: `Instance ${String(number)}`,
      version: '16.4',
      topology: 'STANDALONE',
      replicaSetName: null,
      environments: ['PRODUCTION'],
      tls: false,
      srvHost: null,
      params: {},
      notes: null,
      createdAt: '2026-11-28T09:30:00.000Z',
      updatedAt: '2026-11-29T10:00:00.000Z',
      nodes: [node(1)],
      accounts: [],
      appDatabases: [],
      ...overrides
    }
  }
})

/** An application database user as `dbInstance` answers it: a password is stored, under the secret `usec-<n>`. */
export const appUser = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `usr-${String(number)}`,
  idAppDatabase: 'db-1',
  username: `app${String(number)}`,
  authDatabase: null,
  hostPattern: null,
  roles: [],
  hasPassword: true,
  secretId: `usec-${String(number)}`,
  knownRoles: [],
  unknownRoles: [],
  notes: null,
  ...overrides
})

/** An application database as `dbInstance` answers it, with the users it is given. */
export const appDatabase = (number: number, users: readonly unknown[] = [], overrides: Record<string, unknown> = {}) => ({
  id: `db-${String(number)}`,
  idDbInstance: 'ins-1',
  name: `shop${String(number)}`,
  subdomains: [],
  users,
  ...overrides
})

/** A subdomain that uses a database, as `appDatabases.subdomains` answers it: `www` of its own domain. */
export const usingSubdomain = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `sub-${String(number)}`,
  idDomain: `dom-${String(number)}`,
  fqdn: `www.site${String(number)}.example.test`,
  unicodeFqdn: `www.site${String(number)}.example.test`,
  ...overrides
})

/** The answer of `dbInstances` for a picker: the id, the name and the engine of each, `ins-1`, `ins-2`... */
export const instanceOptions = (instances: readonly (readonly [string, string])[], total = instances.length) => ({
  data: {
    dbInstances: {
      total,
      items: instances.map(([name, engine], index) => ({ id: `ins-${String(index + 1)}`, name, engine }))
    }
  }
})

/** The answer of `dbInstance` for the forms of a subdomain's database users: its name, engine, topology and databases with their users. */
export const instanceDatabases = (
  number: number,
  engine: string,
  databases: readonly { readonly id: string; readonly name: string; readonly users: readonly (readonly [string, string])[] }[],
  topology = 'STANDALONE',
  name = `Instance ${String(number)}`
) => ({
  data: {
    dbInstance: {
      id: `ins-${String(number)}`,
      name,
      engine,
      topology,
      appDatabases: databases.map((database) => ({
        id: database.id,
        name: database.name,
        users: database.users.map(([id, username]) => ({ id, username }))
      }))
    }
  }
})
