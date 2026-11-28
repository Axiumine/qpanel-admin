import { describe, expect, it } from 'vitest'

import type { ConnectionSource } from '@/connection/describe'
import { describeConnection } from '@/connection/describe'
import { ENGINES, TOPOLOGIES } from '@/instances/engines'

const source = (overrides: Partial<ConnectionSource> = {}): ConnectionSource => ({
  instance: {
    engine: 'MONGODB',
    topology: 'REPLICA_SET',
    replicaSetName: 'rs0',
    tls: true,
    srvHost: 'cluster0.example.test',
    params: { authSource: 'admin', retryWrites: true, maxPoolSize: 20 },
    nodes: [
      { host: 'db1.example.test', port: 27_017, position: 0 },
      { host: 'db2.example.test', port: 27_018, position: 1 }
    ]
  },
  database: 'shop',
  user: { username: 'app', hostPattern: '10.0.%', authDatabase: 'admin', roles: ['readWrite', 'read@reports'] },
  secretId: 'sec-1',
  ...overrides
})

describe('describeConnection', () => {
  it('maps what the service answers one to one onto the input of the builders, without a password', () => {
    expect(describeConnection(source())).toEqual({
      instance: {
        engine: 'mongodb',
        topology: 'replica_set',
        replicaSetName: 'rs0',
        tls: true,
        srvHost: 'cluster0.example.test',
        params: { authSource: 'admin', retryWrites: true, maxPoolSize: 20 }
      },
      nodes: [
        { host: 'db1.example.test', port: 27_017, position: 0 },
        { host: 'db2.example.test', port: 27_018, position: 1 }
      ],
      database: 'shop',
      user: { username: 'app', hostPattern: '10.0.%', authDatabase: 'admin', roles: ['readWrite', 'read@reports'] }
    })
  })

  it('keeps the nodes in the order the service gave them', () => {
    const nodes = [
      { host: 'b.example.test', port: 1, position: 0 },
      { host: 'a.example.test', port: 2, position: 1 }
    ]

    expect(describeConnection(source({ instance: { ...source().instance, nodes } })).nodes).toEqual(nodes)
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
    expect(Object.keys(describeConnection(source())).sort()).toEqual(['database', 'instance', 'nodes', 'user'])
    expect(JSON.stringify(describeConnection(source()))).not.toContain('sec-1')
  })

  it.each(ENGINES.map((engine) => [engine, engine.toLowerCase()]))('writes the engine %s as %s', (engine, key) => {
    expect(describeConnection(source({ instance: { ...source().instance, engine } })).instance.engine).toBe(key)
  })

  it.each(TOPOLOGIES.map((topology) => [topology, topology.toLowerCase()]))('writes the topology %s as %s', (topology, key) => {
    expect(describeConnection(source({ instance: { ...source().instance, topology } })).instance.topology).toBe(key)
  })
})
