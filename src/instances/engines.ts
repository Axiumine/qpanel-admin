/** The database engines qPanel keeps instances of: the service's `DbEngine`, in the order a picker lists it. */
export const ENGINES = ['MONGODB', 'REDIS', 'POSTGRES', 'MYSQL'] as const

export type EngineName = (typeof ENGINES)[number]

export const ENGINE_LABEL: Record<EngineName, string> = {
  MONGODB: 'MongoDB',
  REDIS: 'Redis',
  POSTGRES: 'PostgreSQL',
  MYSQL: 'MySQL'
}

/** How an instance is laid out: the service's `DbTopology`. */
export const TOPOLOGIES = ['STANDALONE', 'REPLICA_SET', 'SHARDED', 'CLUSTER', 'SENTINEL'] as const

export type TopologyName = (typeof TOPOLOGIES)[number]

export const TOPOLOGY_LABEL: Record<TopologyName, string> = {
  STANDALONE: 'Standalone',
  REPLICA_SET: 'Replica set',
  SHARDED: 'Sharded',
  CLUSTER: 'Cluster',
  SENTINEL: 'Sentinel'
}

/**
 * The topologies each engine has, in the order a picker lists them (the service's `TOPOLOGIES`): anything else is `BAD_USER_INPUT`.
 * Every engine has `STANDALONE`, and it comes first.
 */
export const ENGINE_TOPOLOGIES: Readonly<Record<EngineName, readonly TopologyName[]>> = {
  MONGODB: ['STANDALONE', 'REPLICA_SET', 'SHARDED'],
  REDIS: ['STANDALONE', 'CLUSTER', 'SENTINEL'],
  POSTGRES: ['STANDALONE', 'REPLICA_SET', 'CLUSTER'],
  MYSQL: ['STANDALONE', 'REPLICA_SET', 'CLUSTER']
}

/** Whether the engine has this topology. */
export const hasTopology = (engine: EngineName, topology: TopologyName): boolean => ENGINE_TOPOLOGIES[engine].includes(topology)

/** A replica set name goes with a MongoDB replica set and with nothing else. */
export const hasReplicaSetName = (engine: EngineName, topology: TopologyName): boolean =>
  engine === 'MONGODB' && topology === 'REPLICA_SET'

/** The engine a filter's `<select>` chose, or `''` for "all": a value that is none of the engines is "all" too. */
export const engineOf = (value: string): EngineName | '' => ENGINES.find((name) => name === value) ?? ''
