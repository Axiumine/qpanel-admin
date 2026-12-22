import { buildConnectionOutputs } from '@axiumine/qpanel-common/connection/outputs'
import { describe, expect, it } from 'vitest'

import type { ConnectionSource } from '@/connection/describe'
import { describeConnection, hasNodeChoice } from '@/connection/describe'
import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_TOPOLOGIES, ENGINES, nameFieldOf, TOPOLOGIES } from '@/instances/engines'

import { connectionNode, connectionSource } from '../helpers/connection'

/** Three nodes in order, `a`, `b` and `c`, with the roles given. */
const nodesWith = (...roles: readonly (string | null)[]) =>
  roles.map((nodeRole, position) =>
    connectionNode({ host: `${'abc'.charAt(position)}.example.test`, port: position + 1, position, nodeRole })
  )

/** The hosts, in order, that the builders are given for a layout whose nodes have these roles. */
const hostsOf = (engine: EngineName, topology: TopologyName, ...roles: readonly (string | null)[]) =>
  describeConnection(
    connectionSource({
      instance: { ...connectionSource().instance, engine, topology, nodes: nodesWith(...roles) }
    })
  ).nodes.map((node) => node.host.charAt(0))

const source = (overrides: Partial<ConnectionSource> = {}): ConnectionSource => ({
  instance: {
    engine: 'MONGODB',
    topology: 'REPLICA_SET',
    replicaSetName: 'rs0',
    tls: true,
    srvHost: 'cluster0.example.test',
    params: { authSource: 'admin', retryWrites: true, maxPoolSize: 20 },
    nodes: [
      { host: 'db1.example.test', port: 27_017, position: 0, nodeRole: 'data' },
      { host: 'db2.example.test', port: 27_018, position: 1, nodeRole: null }
    ]
  },
  database: 'shop',
  user: { username: 'app', hostPattern: '10.0.%', authDatabase: 'admin', roles: ['readWrite', 'read@reports'] },
  secretId: 'sec-1',
  ...overrides
})

describe('describeConnection', () => {
  it('maps what the service answers onto the input of the builders, without a password and without the roles', () => {
    expect(describeConnection(source())).toStrictEqual({
      instance: {
        engine: 'mongodb',
        topology: 'replica_set',
        replicaSetName: 'rs0',
        tls: true,
        srvHost: 'cluster0.example.test',
        params: { authSource: 'admin', retryWrites: true, maxPoolSize: 20 }
      },
      nodes: [
        { host: 'db1.example.test', port: 27_017, position: 0, nodeRole: 'data' },
        { host: 'db2.example.test', port: 27_018, position: 1, nodeRole: null }
      ],
      nodeChoice: 'first',
      database: 'shop',
      user: { username: 'app', hostPattern: '10.0.%', authDatabase: 'admin', roles: ['readWrite', 'read@reports'] }
    })
  })

  it('keeps the nodes in the order the service gave them', () => {
    const nodes = [
      connectionNode({ host: 'b.example.test', port: 1, position: 0 }),
      connectionNode({ host: 'a.example.test', port: 2, position: 1 })
    ]

    expect(describeConnection(source({ instance: { ...source().instance, nodes } })).nodes).toEqual([
      { host: 'b.example.test', port: 1, position: 0, nodeRole: null },
      { host: 'a.example.test', port: 2, position: 1, nodeRole: null }
    ])
  })

  it('carries the choice of a node as it was made', () => {
    expect(describeConnection(source(), 'by_role').nodeChoice).toBe('by_role')
  })

  it('keeps the nulls: no database for a management account, no replica set, no SRV host, no host part, no authentication database', () => {
    const description = describeConnection(
      source({
        instance: { ...source().instance, replicaSetName: null, srvHost: null, tls: false },
        database: null,
        user: { username: 'admin', hostPattern: null, authDatabase: null, roles: [] }
      })
    )

    expect(description.database).toBeNull()
    expect(description.instance).toMatchObject({ replicaSetName: null, srvHost: null, tls: false })
    expect(description.user).toEqual({ username: 'admin', hostPattern: null, authDatabase: null, roles: [] })
  })

  it('carries no password and no secret id', () => {
    expect(Object.keys(describeConnection(source())).sort()).toEqual(['database', 'instance', 'nodeChoice', 'nodes', 'user'])
    expect(JSON.stringify(describeConnection(source()))).not.toContain('sec-1')
  })

  it.each(ENGINES.map((engine) => [engine, engine.toLowerCase()]))('writes the engine %s as %s', (engine, key) => {
    expect(describeConnection(source({ instance: { ...source().instance, engine } })).instance.engine).toBe(key)
  })

  it.each(TOPOLOGIES.map((topology) => [topology, topology.toLowerCase()]))('writes the topology %s as %s', (topology, key) => {
    expect(describeConnection(source({ instance: { ...source().instance, topology } })).instance.topology).toBe(key)
  })
})

describe('the nodes a client is pointed at', () => {
  it.each([
    ['MONGODB', 'SHARDED', 'mongos'],
    ['REDIS', 'SENTINEL', 'sentinel']
  ] as const)('are, for %s %s, the %s nodes alone, in their order', (engine, topology, role) => {
    expect(hostsOf(engine, topology, 'data', role, null)).toEqual(['b'])
    expect(hostsOf(engine, topology, role, 'data', role)).toEqual(['a', 'c'])
  })

  it.each([
    ['MONGODB', 'SHARDED', ['config', 'shard', null]],
    ['REDIS', 'SENTINEL', ['data', 'Sentinel', null]],
    ['MONGODB', 'SHARDED', [null, null, null]]
  ] as const)('are all of them for %s %s when none is marked as the way in: %j', (engine, topology, roles) => {
    expect(hostsOf(engine, topology, ...roles)).toEqual(['a', 'b', 'c'])
  })

  const others = ENGINES.flatMap((engine) => ENGINE_TOPOLOGIES[engine].map((topology) => [engine, topology] as const)).filter(
    ([engine, topology]) => !(engine === 'MONGODB' && topology === 'SHARDED') && !(engine === 'REDIS' && topology === 'SENTINEL')
  )

  it.each(others)('are all of them for %s %s, whatever roles they have', (engine, topology) => {
    expect(hostsOf(engine, topology, 'mongos', 'sentinel', 'router')).toEqual(['a', 'b', 'c'])
  })

  it('reach a MongoDB sharded cluster through its routers only', () => {
    const outputs = buildConnectionOutputs({
      ...describeConnection(
        connectionSource({
          instance: {
            ...connectionSource().instance,
            engine: 'MONGODB',
            topology: 'SHARDED',
            nodes: nodesWith('config', 'mongos', 'shard')
          }
        })
      ),
      password: null
    })
    const text = outputs.map((output) => output.text).join('\n')

    expect(text).toContain('b.example.test:2')
    expect(text).not.toContain('a.example.test')
    expect(text).not.toContain('c.example.test')
  })

  // The note is the library's from 0.6.1: the range in package.json must not fall back below it.
  it('say in the Redis create script of a master with replicas that the user is made on every one of them', () => {
    const outputs = buildConnectionOutputs({
      ...describeConnection(
        connectionSource({
          instance: {
            ...connectionSource().instance,
            engine: 'REDIS',
            topology: 'REPLICA_SET',
            nodes: nodesWith('master', 'replica')
          },
          database: null
        })
      ),
      password: null
    })
    const script = outputs.find((output) => output.id === 'redis.create')?.text

    expect(script?.split('\n')[0]).toBe('# ACLs are per node: run this on the master and on every replica')
  })

  it('give a Sentinel client the Sentinels, and the master name the form promises when none is saved', () => {
    const outputs = buildConnectionOutputs({
      ...describeConnection(
        connectionSource({
          instance: {
            ...connectionSource().instance,
            engine: 'REDIS',
            topology: 'SENTINEL',
            nodes: nodesWith('data', 'sentinel', 'sentinel')
          },
          database: null
        })
      ),
      password: null
    })
    const snippet = outputs.find((output) => output.id === 'redis.sentinel')?.text

    expect(snippet).not.toContain('a.example.test')
    expect(snippet).toContain('b.example.test')
    expect(snippet).toContain('c.example.test')
    expect(snippet).toContain('name: "mymaster"')
    expect(nameFieldOf('REDIS', 'SENTINEL')?.hint).toContain('mymaster')
  })
})

describe('the choice of a node', () => {
  const source = (
    topology: TopologyName,
    engine: EngineName,
    roles: readonly (string | null)[],
    srvHost: string | null = null
  ) => connectionSource({ instance: { ...connectionSource().instance, engine, topology, srvHost, nodes: nodesWith(...roles) } })

  it('is there where the order by role names other nodes, or names them in another order', () => {
    expect(hasNodeChoice(source('REPLICA_SET', 'POSTGRES', ['standby', 'primary']))).toBe(true)
    // A MongoDB address lists every node, so leaving the arbiter out changes it.
    expect(hasNodeChoice(source('REPLICA_SET', 'MONGODB', ['primary', 'arbiter']))).toBe(true)
  })

  it('is there with a DNS seed list, for the outputs that go through the nodes', () => {
    expect(hasNodeChoice(source('REPLICA_SET', 'MONGODB', ['secondary', 'primary'], 'db.example.test'))).toBe(true)
  })

  it.each([
    ['one node', source('STANDALONE', 'POSTGRES', [null])],
    ['nodes already in the order of their roles', source('REPLICA_SET', 'POSTGRES', ['primary', 'standby'])],
    ['two mongos routers', source('SHARDED', 'MONGODB', ['mongos', 'mongos', 'shard'])],
    ['two Sentinels', source('SENTINEL', 'REDIS', ['master', 'sentinel', 'sentinel'])],
    [
      'a DNS seed list and nodes already in order',
      source('REPLICA_SET', 'MONGODB', ['primary', 'secondary'], 'db.example.test')
    ],
    ['a DNS seed list and no node', source('REPLICA_SET', 'MONGODB', [], 'db.example.test')],
    ['no node that holds data', source('REPLICA_SET', 'MONGODB', ['arbiter', 'arbiter'])]
  ])('is not there with %s', (_label, value) => {
    expect(hasNodeChoice(value)).toBe(false)
  })
})
