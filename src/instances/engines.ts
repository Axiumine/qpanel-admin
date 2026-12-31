import type { InstanceDescription } from '@axiumine/qpanel-common/connection/types'

/** The database engines qPanel keeps instances of: the service's `DbEngine`, in the order a picker lists it. */
export const ENGINES = ['MONGODB', 'REDIS', 'POSTGRES', 'MYSQL', 'NEO4J', 'QDRANT'] as const

export type EngineName = (typeof ENGINES)[number]

export const ENGINE_LABEL: Record<EngineName, string> = {
  MONGODB: 'MongoDB',
  REDIS: 'Redis',
  POSTGRES: 'PostgreSQL',
  MYSQL: 'MySQL',
  NEO4J: 'Neo4j',
  QDRANT: 'Qdrant'
}

/** How an instance is laid out: the service's `DbTopology`. */
export const TOPOLOGIES = ['STANDALONE', 'REPLICA_SET', 'SHARDED', 'CLUSTER', 'SENTINEL'] as const

export type TopologyName = (typeof TOPOLOGIES)[number]

/** A topology in a filter over every engine, where no engine's own words apply. */
export const TOPOLOGY_FILTER_LABEL: Record<TopologyName, string> = {
  STANDALONE: 'Standalone',
  REPLICA_SET: 'Replicas',
  SHARDED: 'Sharded cluster',
  CLUSTER: 'Cluster',
  SENTINEL: 'Sentinel'
}

/**
 * The topologies each engine has, in the order a picker lists them (the service's table): anything else is `BAD_USER_INPUT`.
 * Every engine has `STANDALONE`, and it comes first.
 */
export const ENGINE_TOPOLOGIES: Readonly<Record<EngineName, readonly TopologyName[]>> = {
  MONGODB: ['STANDALONE', 'REPLICA_SET', 'SHARDED'],
  REDIS: ['STANDALONE', 'REPLICA_SET', 'SENTINEL', 'CLUSTER'],
  POSTGRES: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
  MYSQL: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
  NEO4J: ['STANDALONE', 'CLUSTER'],
  QDRANT: ['STANDALONE', 'CLUSTER']
}

/** What each engine calls its topologies: one stored value reads differently from an engine to another. */
const TOPOLOGY_LABELS: Readonly<Record<EngineName, Readonly<Partial<Record<TopologyName, string>>>>> = {
  MONGODB: { STANDALONE: 'Standalone', REPLICA_SET: 'Replica set', SHARDED: 'Sharded cluster' },
  REDIS: { STANDALONE: 'Standalone', REPLICA_SET: 'Master with replicas', SENTINEL: 'Sentinel', CLUSTER: 'Redis Cluster' },
  POSTGRES: { STANDALONE: 'Standalone', REPLICA_SET: 'Primary with standbys', CLUSTER: 'High-availability cluster' },
  MYSQL: { STANDALONE: 'Standalone', REPLICA_SET: 'Source with replicas', CLUSTER: 'Cluster (InnoDB, Galera, NDB)' },
  NEO4J: { STANDALONE: 'Standalone', CLUSTER: 'Cluster' },
  QDRANT: { STANDALONE: 'Standalone', CLUSTER: 'Distributed cluster' }
}

/** A topology as a person reads it for this engine: its label, or the stored value for one the engine does not have. */
export const topologyLabel = (engine: EngineName, topology: TopologyName): string =>
  TOPOLOGY_LABELS[engine][topology] ?? topology

/** Whether the engine has this topology. */
export const hasTopology = (engine: EngineName, topology: TopologyName): boolean => ENGINE_TOPOLOGIES[engine].includes(topology)

/** The name that goes with a layout (`replicaSetName`): what its field is called, and what the form says under it. */
export interface NameField {
  readonly label: string
  readonly hint: string
}

/** The layouts that have a name: a MongoDB replica set, and the master that Redis Sentinels watch. */
const NAME_FIELDS: Readonly<Partial<Record<EngineName, Readonly<Partial<Record<TopologyName, NameField>>>>>> = {
  MONGODB: { REPLICA_SET: { label: 'Replica set name', hint: 'Optional. The name of the MongoDB replica set.' } },
  REDIS: {
    SENTINEL: {
      label: 'Master name',
      hint: 'Optional. The name the Sentinels know the master by; mymaster is used when empty.'
    }
  }
}

/** The name field of this layout, or `null` where there is no name to give: the form hides it and sends `null`. */
export const nameFieldOf = (engine: EngineName, topology: TopologyName): NameField | null =>
  NAME_FIELDS[engine]?.[topology] ?? null

/** An SRV record host is how a `mongodb+srv` connection finds its servers: no other engine has one. */
export const hasSrvHost = (engine: EngineName): boolean => engine === 'MONGODB'

/** The engine a filter's `<select>` chose, or `''` for "all": a value that is none of the engines is "all" too. */
export const engineOf = (value: string): EngineName | '' => ENGINES.find((name) => name === value) ?? ''

/** The engine as `@axiumine/qpanel-common` names it (lower case): the input of its connection builders. */
export const ENGINE_KEY = {
  MONGODB: 'mongodb',
  REDIS: 'redis',
  POSTGRES: 'postgres',
  MYSQL: 'mysql',
  NEO4J: 'neo4j',
  QDRANT: 'qdrant'
} as const satisfies Record<EngineName, InstanceDescription['engine']>

/** The engine `@axiumine/qpanel-common` names this way: the way back from `ENGINE_KEY`. */
export const ENGINE_OF_KEY: Readonly<Record<InstanceDescription['engine'], EngineName>> = {
  mongodb: 'MONGODB',
  redis: 'REDIS',
  postgres: 'POSTGRES',
  mysql: 'MYSQL',
  neo4j: 'NEO4J',
  qdrant: 'QDRANT'
}

/** The engine an address names (`/engines/postgres`: its lower-case name), or `undefined` when it names none. */
export const engineBySlug = (slug: string): EngineName | undefined => ENGINES.find((name) => ENGINE_KEY[name] === slug)

/** The topology as `@axiumine/qpanel-common` names it (lower case). */
export const TOPOLOGY_KEY = {
  STANDALONE: 'standalone',
  REPLICA_SET: 'replica_set',
  SHARDED: 'sharded',
  CLUSTER: 'cluster',
  SENTINEL: 'sentinel'
} as const satisfies Record<TopologyName, InstanceDescription['topology']>
