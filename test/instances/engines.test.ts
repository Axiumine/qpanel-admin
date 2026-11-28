import { describe, expect, it } from 'vitest'

import {
  ENGINE_KEY,
  ENGINE_LABEL,
  ENGINE_TOPOLOGIES,
  engineBySlug,
  engineOf,
  ENGINES,
  hasReplicaSetName,
  hasTopology,
  TOPOLOGIES,
  TOPOLOGY_KEY,
  TOPOLOGY_LABEL
} from '@/instances/engines'

describe('the engines and their topologies', () => {
  it('list the service enums in the order a picker shows them, with a name for each', () => {
    expect(ENGINES).toEqual(['MONGODB', 'REDIS', 'POSTGRES', 'MYSQL'])
    expect(ENGINE_LABEL).toEqual({ MONGODB: 'MongoDB', REDIS: 'Redis', POSTGRES: 'PostgreSQL', MYSQL: 'MySQL' })
    expect(TOPOLOGIES).toEqual(['STANDALONE', 'REPLICA_SET', 'SHARDED', 'CLUSTER', 'SENTINEL'])
    expect(TOPOLOGY_LABEL).toEqual({
      STANDALONE: 'Standalone',
      REPLICA_SET: 'Replica set',
      SHARDED: 'Sharded',
      CLUSTER: 'Cluster',
      SENTINEL: 'Sentinel'
    })
  })

  it('give each engine the topologies the service gives it, standalone first', () => {
    expect(ENGINE_TOPOLOGIES).toEqual({
      MONGODB: ['STANDALONE', 'REPLICA_SET', 'SHARDED'],
      REDIS: ['STANDALONE', 'CLUSTER', 'SENTINEL'],
      POSTGRES: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
      MYSQL: ['STANDALONE', 'REPLICA_SET', 'CLUSTER']
    })
  })
})

describe('the names the connection builders know', () => {
  it('spell each engine and each topology in the lower case qpanel-common uses', () => {
    expect(ENGINE_KEY).toEqual({ MONGODB: 'mongodb', REDIS: 'redis', POSTGRES: 'postgres', MYSQL: 'mysql' })
    expect(TOPOLOGY_KEY).toEqual({
      STANDALONE: 'standalone',
      REPLICA_SET: 'replica_set',
      SHARDED: 'sharded',
      CLUSTER: 'cluster',
      SENTINEL: 'sentinel'
    })
  })

  it('name every engine and every topology there is, and each once', () => {
    expect(Object.keys(ENGINE_KEY).sort()).toEqual([...ENGINES].sort())
    expect(Object.keys(TOPOLOGY_KEY).sort()).toEqual([...TOPOLOGIES].sort())
    expect(new Set(Object.values(ENGINE_KEY)).size).toBe(ENGINES.length)
    expect(new Set(Object.values(TOPOLOGY_KEY)).size).toBe(TOPOLOGIES.length)
  })
})

describe('hasTopology', () => {
  it.each([
    ['MONGODB', 'SHARDED', true],
    ['MONGODB', 'CLUSTER', false],
    ['MONGODB', 'SENTINEL', false],
    ['REDIS', 'SENTINEL', true],
    ['REDIS', 'REPLICA_SET', false],
    ['REDIS', 'SHARDED', false],
    ['POSTGRES', 'REPLICA_SET', true],
    ['POSTGRES', 'SHARDED', false],
    ['MYSQL', 'CLUSTER', true],
    ['MYSQL', 'SENTINEL', false],
    ['MYSQL', 'STANDALONE', true]
  ] as const)('%s and %s: %s', (engine, topology, expected) => {
    expect(hasTopology(engine, topology)).toBe(expected)
  })
})

describe('hasReplicaSetName', () => {
  it('is true for a MongoDB replica set and for nothing else', () => {
    expect(hasReplicaSetName('MONGODB', 'REPLICA_SET')).toBe(true)
    expect(hasReplicaSetName('MONGODB', 'STANDALONE')).toBe(false)
    expect(hasReplicaSetName('MONGODB', 'SHARDED')).toBe(false)
    expect(hasReplicaSetName('POSTGRES', 'REPLICA_SET')).toBe(false)
    expect(hasReplicaSetName('MYSQL', 'REPLICA_SET')).toBe(false)
    expect(hasReplicaSetName('REDIS', 'SENTINEL')).toBe(false)
  })
})

describe('engineOf', () => {
  it.each(ENGINES)('reads %s as itself', (engine) => {
    expect(engineOf(engine)).toBe(engine)
  })

  it.each(['', 'mongodb', 'ORACLE'])('reads %j as "all"', (value) => {
    expect(engineOf(value)).toBe('')
  })
})

describe('engineBySlug', () => {
  it.each([
    ['mongodb', 'MONGODB'],
    ['redis', 'REDIS'],
    ['postgres', 'POSTGRES'],
    ['mysql', 'MYSQL']
  ])('reads the engine the address %s names', (slug, engine) => {
    expect(engineBySlug(slug)).toBe(engine)
  })

  it.each([
    ['an engine qPanel does not keep', 'oracle'],
    ['the name in upper case', 'POSTGRES'],
    ['nothing', '']
  ])('finds none in %s', (_label, slug) => {
    expect(engineBySlug(slug)).toBeUndefined()
  })
})
