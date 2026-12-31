import type { EngineName, TopologyName } from '@/instances/engines'

/** A role a node may be given: the text that is saved, and what a person reads. */
export interface NodeRoleOption {
  readonly value: string
  readonly label: string
}

const DATA: NodeRoleOption = { value: 'data', label: 'Data node' }
const MONGODB_ARBITER: NodeRoleOption = { value: 'arbiter', label: 'Arbiter' }
const HIDDEN: NodeRoleOption = { value: 'hidden', label: 'Hidden member' }
const DELAYED: NodeRoleOption = { value: 'delayed', label: 'Delayed member' }
const PROXY: NodeRoleOption = { value: 'proxy', label: 'Proxy' }
const ROUTER: NodeRoleOption = { value: 'router', label: 'Router' }

/**
 * The roles a node is offered, by engine and topology, in the order a picker lists them; a layout that is not listed (every standalone,
 * a Redis Cluster, a distributed Qdrant cluster, whose nodes are peers) has none. The service keeps free text: this list is the web app's.
 *
 * Where failover is automatic a node's primary or secondary role changes by itself, so it is not something to write down: MongoDB, the
 * high-availability clusters of PostgreSQL and MySQL, Sentinel and Redis Cluster offer neither. Neo4j's primary and secondary are what a
 * server is set up to host, which does not change by itself: a Neo4j cluster offers both.
 */
export const NODE_ROLES: Readonly<Record<EngineName, Readonly<Partial<Record<TopologyName, readonly NodeRoleOption[]>>>>> = {
  MONGODB: {
    REPLICA_SET: [DATA, MONGODB_ARBITER, HIDDEN, DELAYED],
    SHARDED: [
      { value: 'mongos', label: 'mongos router' },
      { value: 'config', label: 'Config server' },
      { value: 'shard', label: 'Shard member' },
      MONGODB_ARBITER,
      HIDDEN,
      DELAYED
    ]
  },
  REDIS: {
    REPLICA_SET: [
      { value: 'master', label: 'Master' },
      { value: 'replica', label: 'Replica' }
    ],
    SENTINEL: [DATA, { value: 'sentinel', label: 'Sentinel' }]
  },
  POSTGRES: {
    REPLICA_SET: [{ value: 'primary', label: 'Primary' }, { value: 'replica', label: 'Standby' }, PROXY],
    CLUSTER: [DATA, { value: 'witness', label: 'Witness' }, PROXY]
  },
  MYSQL: {
    REPLICA_SET: [{ value: 'primary', label: 'Source' }, { value: 'replica', label: 'Replica' }, ROUTER],
    CLUSTER: [DATA, { value: 'arbitrator', label: 'Arbitrator' }, ROUTER]
  },
  NEO4J: {
    CLUSTER: [
      { value: 'primary', label: 'Primary' },
      { value: 'secondary', label: 'Secondary' }
    ]
  },
  QDRANT: {}
}

/** The roles of a layout, none for a layout that has nothing to tell its nodes apart. */
export const nodeRolesOf = (engine: EngineName, topology: TopologyName): readonly NodeRoleOption[] =>
  NODE_ROLES[engine][topology] ?? []

/** A node's role as a person reads it: the label the engine gives it, in whichever topology, or the saved text itself. */
export const nodeRoleText = (engine: EngineName, role: string): string =>
  Object.values(NODE_ROLES[engine])
    .flat()
    .find((option) => option.value === role)?.label ?? role

/**
 * The roles a node's picker offers: the layout's, and the role to keep when that list does not have it (at the end), so that saving the
 * form does not lose it. An empty `kept` adds nothing. No option at all means that there is nothing to choose.
 */
export const nodeRoleOptions = (engine: EngineName, topology: TopologyName, kept: string): readonly NodeRoleOption[] => {
  const offered = nodeRolesOf(engine, topology)

  return kept === '' || offered.some((option) => option.value === kept)
    ? offered
    : [...offered, { value: kept, label: nodeRoleText(engine, kept) }]
}
