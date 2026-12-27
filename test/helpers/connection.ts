import type { ConnectionInstance, ConnectionNode, ConnectionSource } from '@/connection/describe'

/** A node of a connection as the service answers it: the first one, with no role, unless told otherwise. */
export const connectionNode = (overrides: Partial<ConnectionNode> = {}): ConnectionNode => ({
  host: 'db1.example.test',
  port: 5432,
  position: 0,
  nodeRole: null,
  ...overrides
})

/** The instance of a connection as the service answers it: a standalone PostgreSQL on one node, unless told otherwise. */
export const connectionInstance = (overrides: Partial<ConnectionInstance> = {}): ConnectionInstance => ({
  engine: 'POSTGRES',
  topology: 'STANDALONE',
  replicaSetName: null,
  tls: false,
  srvHost: null,
  params: {},
  nodes: [connectionNode()],
  ...overrides
})

/** A source for the connection panel: an application user `app` on the database `shop`, a password stored under `sec-1`. */
export const connectionSource = (overrides: Partial<ConnectionSource> = {}): ConnectionSource => ({
  instance: connectionInstance(),
  database: 'shop',
  user: { username: 'app', hostPattern: null, authDatabase: null, roles: [] },
  secretId: 'sec-1',
  ...overrides
})

/** The answer of `appDatabaseUser(id)` for a connection panel. */
export const userConnectionReply = (
  overrides: Record<string, unknown> = {},
  instance: Partial<ConnectionInstance> = {},
  database = 'shop'
) => ({
  data: {
    appDatabaseUser: {
      id: 'usr-1',
      username: 'app',
      authDatabase: null,
      hostPattern: null,
      roles: [],
      secretId: 'sec-1',
      appDatabase: { name: database, instance: connectionInstance(instance) },
      ...overrides
    }
  }
})

/** The answer of `dbAccount(id)` for a connection panel. */
export const accountConnectionReply = (overrides: Record<string, unknown> = {}, instance: Partial<ConnectionInstance> = {}) => ({
  data: {
    dbAccount: {
      id: 'acc-1',
      username: 'root',
      authDatabase: null,
      hostPattern: null,
      roles: [],
      secretId: 'sec-1',
      instance: connectionInstance(instance),
      ...overrides
    }
  }
})

/** A MongoDB instance: the one engine whose builders write all five kinds of output. */
export const MONGODB: Partial<ConnectionInstance> = {
  engine: 'MONGODB',
  nodes: [connectionNode({ port: 27_017 })]
}

/** A MongoDB replica set of two nodes that has an SRV record too. */
export const SRV_MONGODB: Partial<ConnectionInstance> = {
  engine: 'MONGODB',
  topology: 'REPLICA_SET',
  replicaSetName: 'rs0',
  srvHost: 'cluster0.example.test',
  nodes: [
    connectionNode({ host: 'db1.example.test', port: 27_017 }),
    connectionNode({ host: 'db2.example.test', port: 27_018, position: 1 })
  ]
}
