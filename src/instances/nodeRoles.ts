import type { EngineName } from '@/instances/engines'

/** A role a node may be given: the text that is saved, and what a person reads. */
export interface NodeRoleOption {
  readonly value: string
  readonly label: string
}

/**
 * The roles a node of each engine is offered, in the order a picker lists them. The service keeps free text: this list is the web app's.
 * MongoDB has no primary and no secondary, which a replica set elects and changes whenever a node goes down and comes back.
 */
export const NODE_ROLES: Readonly<Record<EngineName, readonly NodeRoleOption[]>> = {
  MONGODB: [
    { value: 'data', label: 'Data node' },
    { value: 'arbiter', label: 'Arbiter' },
    { value: 'hidden', label: 'Hidden member' },
    { value: 'delayed', label: 'Delayed member' },
    { value: 'mongos', label: 'mongos router' },
    { value: 'config', label: 'Config server' },
    { value: 'shard', label: 'Shard member' }
  ],
  POSTGRES: [
    { value: 'primary', label: 'Primary' },
    { value: 'replica', label: 'Replica' },
    { value: 'witness', label: 'Witness' },
    { value: 'proxy', label: 'Proxy' }
  ],
  MYSQL: [
    { value: 'primary', label: 'Primary' },
    { value: 'replica', label: 'Replica' },
    { value: 'router', label: 'Router' },
    { value: 'arbitrator', label: 'Arbitrator' }
  ],
  REDIS: [
    { value: 'master', label: 'Master' },
    { value: 'replica', label: 'Replica' },
    { value: 'sentinel', label: 'Sentinel' }
  ]
}

const knownRole = (engine: EngineName, role: string): NodeRoleOption | undefined =>
  NODE_ROLES[engine].find((option) => option.value === role)

/**
 * The roles a node's picker offers: the engine's, and the role the node was saved with when the engine's list does not have it (as
 * itself, at the end), so that saving the form keeps it. A node saved with no role adds nothing.
 */
export const nodeRoleOptions = (engine: EngineName, saved: string): readonly NodeRoleOption[] =>
  saved === '' || knownRole(engine, saved) !== undefined
    ? NODE_ROLES[engine]
    : [...NODE_ROLES[engine], { value: saved, label: saved }]

/** A node's role as a person reads it: the label of a role the engine has, or the saved text itself. */
export const nodeRoleText = (engine: EngineName, role: string): string => knownRole(engine, role)?.label ?? role
