import { describe, expect, it } from 'vitest'

import {
  ENGINE_KEY,
  ENGINE_LABEL,
  ENGINE_OF_KEY,
  ENGINE_TOPOLOGIES,
  engineBySlug,
  engineOf,
  ENGINES,
  hasSrvHost,
  hasTopology,
  nameFieldOf,
  TOPOLOGIES,
  TOPOLOGY_KEY,
  topologyLabel
} from '@/instances/engines'

describe('the engines and their topologies', () => {
  it('list the service enums in the order a picker shows them, with a name for each', () => {
    expect(ENGINES).toEqual(['MONGODB', 'REDIS', 'POSTGRES', 'MYSQL', 'NEO4J', 'QDRANT'])
    expect(ENGINE_LABEL).toEqual({
      MONGODB: 'MongoDB',
      REDIS: 'Redis',
      POSTGRES: 'PostgreSQL',
      MYSQL: 'MySQL',
      NEO4J: 'Neo4j',
      QDRANT: 'Qdrant'
    })
    expect(TOPOLOGIES).toEqual(['STANDALONE', 'REPLICA_SET', 'SHARDED', 'CLUSTER', 'SENTINEL'])
  })

  it('give each engine the topologies the service gives it, standalone first', () => {
    expect(ENGINE_TOPOLOGIES).toEqual({
      MONGODB: ['STANDALONE', 'REPLICA_SET', 'SHARDED'],
      REDIS: ['STANDALONE', 'REPLICA_SET', 'SENTINEL', 'CLUSTER'],
      POSTGRES: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
      MYSQL: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
      NEO4J: ['STANDALONE', 'CLUSTER'],
      QDRANT: ['STANDALONE', 'CLUSTER']
    })
  })
})

describe('topologyLabel', () => {
  it.each([
    ['MONGODB', ['Standalone', 'Replica set', 'Sharded cluster']],
    ['REDIS', ['Standalone', 'Master with replicas', 'Sentinel', 'Redis Cluster']],
    ['POSTGRES', ['Standalone', 'Primary with standbys', 'High-availability cluster']],
    ['MYSQL', ['Standalone', 'Source with replicas', 'Cluster (InnoDB, Galera, NDB)']],
    ['NEO4J', ['Standalone', 'Cluster']],
    ['QDRANT', ['Standalone', 'Distributed cluster']]
  ] as const)('names the topologies of %s as that engine calls them', (engine, labels) => {
    expect(ENGINE_TOPOLOGIES[engine].map((topology) => topologyLabel(engine, topology))).toEqual(labels)
  })

  it.each([
    ['MONGODB', 'CLUSTER'],
    ['POSTGRES', 'SENTINEL'],
    ['MYSQL', 'SHARDED'],
    ['REDIS', 'SHARDED'],
    ['NEO4J', 'REPLICA_SET'],
    ['QDRANT', 'SHARDED']
  ] as const)('shows %s a topology it lacks as it is stored: %s', (engine, topology) => {
    expect(topologyLabel(engine, topology)).toBe(topology)
  })
})

describe('the names the connection builders know', () => {
  it('spell each engine and each topology in the lower case qpanel-common uses', () => {
    expect(ENGINE_KEY).toEqual({
      MONGODB: 'mongodb',
      REDIS: 'redis',
      POSTGRES: 'postgres',
      MYSQL: 'mysql',
      NEO4J: 'neo4j',
      QDRANT: 'qdrant'
    })
    expect(ENGINE_OF_KEY).toEqual(Object.fromEntries(ENGINES.map((engine) => [ENGINE_KEY[engine], engine])))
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
    ['REDIS', 'REPLICA_SET', true],
    ['REDIS', 'SHARDED', false],
    ['POSTGRES', 'REPLICA_SET', true],
    ['POSTGRES', 'SHARDED', false],
    ['MYSQL', 'CLUSTER', true],
    ['MYSQL', 'SENTINEL', false],
    ['MYSQL', 'STANDALONE', true],
    ['NEO4J', 'CLUSTER', true],
    ['NEO4J', 'REPLICA_SET', false],
    ['QDRANT', 'CLUSTER', true],
    ['QDRANT', 'SENTINEL', false]
  ] as const)('%s and %s: %s', (engine, topology, expected) => {
    expect(hasTopology(engine, topology)).toBe(expected)
  })
})

describe('nameFieldOf', () => {
  const layouts = ENGINES.flatMap((engine) => TOPOLOGIES.map((topology) => [engine, topology] as const))

  it('asks a MongoDB replica set for its name', () => {
    expect(nameFieldOf('MONGODB', 'REPLICA_SET')).toEqual({
      label: 'Replica set name',
      hint: 'Optional. The name of the MongoDB replica set.'
    })
  })

  it('asks Redis Sentinel for the master name', () => {
    expect(nameFieldOf('REDIS', 'SENTINEL')).toEqual({
      label: 'Master name',
      hint: 'Optional. The name the Sentinels know the master by; mymaster is used when empty.'
    })
  })

  it('asks no other engine and topology for a name', () => {
    expect(layouts.filter(([engine, topology]) => nameFieldOf(engine, topology) !== null)).toEqual([
      ['MONGODB', 'REPLICA_SET'],
      ['REDIS', 'SENTINEL']
    ])
  })
})

describe('hasSrvHost', () => {
  it('is true for MongoDB and for no other engine', () => {
    expect(ENGINES.filter(hasSrvHost)).toEqual(['MONGODB'])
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
    ['mysql', 'MYSQL'],
    ['neo4j', 'NEO4J'],
    ['qdrant', 'QDRANT']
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
