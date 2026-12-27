import { buildConnectionOutputs } from '@axiumine/qpanel-common/connection/outputs'
import { MASK } from '@axiumine/qpanel-common/connection/types'
import { describe, expect, it } from 'vitest'

import type { ConnectionInstance, ConnectionSource } from '@/connection/describe'
import { describeConnection } from '@/connection/describe'
import { connectionOutputs } from '@/connection/outputs'

import { connectionInstance, connectionNode, connectionSource, SRV_MONGODB } from '../helpers/connection'
import { FAKE_PASSWORD } from '../helpers/instances'

const describing = (instance: Partial<ConnectionInstance> = {}, overrides: Partial<ConnectionSource> = {}) =>
  describeConnection(connectionSource({ instance: connectionInstance({ ...SRV_MONGODB, ...instance }), ...overrides }))

const written = (instance: Partial<ConnectionInstance> = {}, password: string | null = null) =>
  connectionOutputs(describing(instance), password) ?? []

const textOf = (id: string, instance: Partial<ConnectionInstance> = {}) =>
  written(instance).find((output) => output.id === id)?.text

/** The ids of the library for a MongoDB instance reached through its nodes, in its order. */
const PLAIN_IDS = [
  'mongodb.uri',
  'mongodb.mongosh',
  'mongodb.mongosh-flags',
  'mongodb.node',
  'mongodb.mongoose',
  'mongodb.compass',
  'mongodb.env-uri',
  'mongodb.env',
  'mongodb.create'
]

/** What an SRV host adds: the library writes no `mongosh --host` with one, and the create script is the same. */
const SRV_IDS = [
  'mongodb.uri.srv',
  'mongodb.mongosh.srv',
  'mongodb.node.srv',
  'mongodb.mongoose.srv',
  'mongodb.compass.srv',
  'mongodb.env-uri.srv',
  'mongodb.env.srv'
]

/** The two nodes as written: MongoDB's default port, the first one's, is left out. */
const HOSTS = 'db1.example.test,db2.example.test:27018'

describe('connectionOutputs of an instance with an SRV host', () => {
  it('lists the connection through the nodes first, and what the SRV host adds after it', () => {
    expect(written().map((output) => output.id)).toEqual([...PLAIN_IDS, ...SRV_IDS])
  })

  it('writes the first ones exactly as the library does for the instance without an SRV host', () => {
    const description = describing()
    const without = buildConnectionOutputs({
      ...description,
      instance: { ...description.instance, srvHost: null },
      password: null
    })

    expect(written().slice(0, PLAIN_IDS.length)).toStrictEqual(without)
  })

  it('writes the others as the library does with the host, marked as SRV in their id and their label, and no other way', () => {
    const library = buildConnectionOutputs({ ...describing(), password: null }).filter(
      (output) => output.id !== 'mongodb.create'
    )

    expect(written().slice(PLAIN_IDS.length)).toStrictEqual(
      library.map((output) => ({ ...output, id: `${output.id}.srv`, label: `${output.label} (SRV)` }))
    )
  })

  it('gives every output an id and a label of its own', () => {
    const outputs = written()

    expect(new Set(outputs.map((output) => output.id)).size).toBe(outputs.length)
    expect(new Set(outputs.map((output) => output.label)).size).toBe(outputs.length)
  })

  it('points the plain outputs at the nodes and the SRV ones at the record, with TLS asked for in both where it is on', () => {
    expect(textOf('mongodb.uri', { tls: true })).toBe(
      `mongodb://app:${MASK}@${HOSTS}/shop?replicaSet=rs0&authSource=shop&tls=true`
    )
    expect(textOf('mongodb.uri.srv', { tls: true })).toBe(
      `mongodb+srv://app:${MASK}@cluster0.example.test/shop?replicaSet=rs0&authSource=shop&tls=true`
    )
    expect(textOf('mongodb.mongosh-flags', { tls: true })).toContain(`mongosh --host 'rs0/${HOSTS}' --tls `)
    expect(textOf('mongodb.env', { tls: true })).toContain(`MONGODB_HOSTS=`)
    expect(textOf('mongodb.env', { tls: true })).toContain('MONGODB_TLS=')
    expect(textOf('mongodb.env', { tls: true })).not.toContain('cluster0')
    expect(textOf('mongodb.env.srv', { tls: true })).toContain('MONGODB_SRV_HOST=')
    expect(textOf('mongodb.env.srv', { tls: true })).not.toContain('db1.example.test')
  })

  it('says tls=false through the nodes where the instance uses no TLS', () => {
    expect(textOf('mongodb.uri', { tls: false })).toBe(
      `mongodb://app:${MASK}@${HOSTS}/shop?replicaSet=rs0&authSource=shop&tls=false`
    )
    expect(textOf('mongodb.mongosh-flags', { tls: false })).not.toContain('--tls')
    expect(textOf('mongodb.env', { tls: false })).not.toContain('MONGODB_TLS')
  })

  it('reaches a sharded cluster through its mongos routers alone', () => {
    const nodes = [
      connectionNode({ host: 'shard.example.test', port: 1, position: 0, nodeRole: 'shard' }),
      connectionNode({ host: 'router.example.test', port: 2, position: 1, nodeRole: 'mongos' })
    ]
    const text = written({ topology: 'SHARDED', nodes })
      .map((output) => output.text)
      .join('\n')

    expect(text).toContain('mongodb://app:********@router.example.test:2/shop')
    expect(text).not.toContain('shard.example.test')
  })

  it('puts the same password in both where there is one, under the same ids', () => {
    const revealed = written({}, FAKE_PASSWORD)

    expect(revealed.map((output) => output.id)).toEqual(written().map((output) => output.id))
    expect(revealed.map((output) => output.text).join('\n')).not.toContain(MASK)

    for (const output of revealed.filter((each) => each.secret)) expect(output.text).toContain(FAKE_PASSWORD)
  })

  it('writes the SRV ones alone for an instance with no node to list', () => {
    expect(written({ nodes: [] }).map((output) => output.id)).toEqual([...SRV_IDS, 'mongodb.create.srv'])
  })

  it('writes the plain ones alone for a record the library refuses', () => {
    expect(written({ srvHost: 'not a host' }).map((output) => output.id)).toEqual(PLAIN_IDS)
  })

  it('writes none when it can write neither', () => {
    expect(connectionOutputs(describing({ nodes: [], srvHost: 'not a host' }), null)).toBeNull()
  })
})

describe('connectionOutputs of MongoDB nodes on the default port', () => {
  const nodes = [
    connectionNode({ host: 'db1.example.test', port: 27_017, position: 0 }),
    connectionNode({ host: '::1', port: 27_017, position: 1 }),
    connectionNode({ host: 'db2.example.test', port: 27_018, position: 2 })
  ]
  const hosts = 'db1.example.test,[::1],db2.example.test:27018'
  const instance = { nodes, srvHost: null }

  it('writes a node on port 27017 as its host alone, an IPv6 one in brackets, and any other port with its host', () => {
    expect(textOf('mongodb.uri', instance)).toContain(`@${hosts}/shop?`)
    expect(textOf('mongodb.mongosh-flags', instance)).toContain(`mongosh --host 'rs0/${hosts}'`)
    expect(textOf('mongodb.env', instance)).toContain(hosts)
    expect(
      written(instance)
        .map((output) => output.text)
        .join('\n')
    ).not.toContain(':27017')
  })

  it('keeps the port 27017 of another engine', () => {
    const postgres = { engine: 'POSTGRES', srvHost: null, nodes: [connectionNode({ port: 27_017 })] } as const

    expect(textOf('postgres.uri', postgres)).toContain(':27017/')
  })
})

describe('connectionOutputs of an instance with nothing to add', () => {
  it.each([
    ['MongoDB with no SRV host', { srvHost: null }],
    ['PostgreSQL with a host saved under that name', { engine: 'POSTGRES' }],
    ['MySQL with a host saved under that name', { engine: 'MYSQL' }],
    ['Redis with a host saved under that name', { engine: 'REDIS' }]
  ] as const)('is what the library writes, once: %s', (_label, instance) => {
    const description = describing(instance, { database: '0' })

    expect(connectionOutputs(description, null)).toStrictEqual(buildConnectionOutputs({ ...description, password: null }))
  })

  it('is nothing for an instance with no node and no SRV host', () => {
    expect(connectionOutputs(describing({ nodes: [], srvHost: null }), null)).toBeNull()
  })
})
