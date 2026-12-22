import { buildConnectionOutputs } from '@axiumine/qpanel-common/connection/outputs'
import type { ConnectionInput, NodeChoice } from '@axiumine/qpanel-common/connection/types'

import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_KEY, TOPOLOGY_KEY } from '@/instances/engines'

/** The instance of a credential, as the service answers it for a connection (`DbAccountConnection`, `AppDatabaseUserConnection`). */
export interface ConnectionInstance {
  readonly engine: EngineName
  readonly topology: TopologyName
  readonly replicaSetName: string | null
  readonly tls: boolean
  readonly srvHost: string | null
  readonly params: { readonly [key: string]: string | number | boolean }
  /** In the order the instance lists them, which the service keeps and the builders read. */
  readonly nodes: readonly ConnectionNode[]
}

/** A node of that instance, with the role it was given. */
export interface ConnectionNode {
  readonly host: string
  readonly port: number
  readonly position: number
  readonly nodeRole: string | null
}

/**
 * Who connects and where, as the service answers it: a management account (`database` is `null`: it connects to the instance) or an
 * application database user (`database` is the name of its database, `authDatabase` is `null`). `secretId` is what `revealSecret`
 * takes, or `null` when no password is stored. Never a password.
 */
export interface ConnectionSource {
  readonly instance: ConnectionInstance
  readonly database: string | null
  readonly user: {
    readonly username: string
    readonly hostPattern: string | null
    readonly authDatabase: string | null
    readonly roles: readonly string[]
  }
  readonly secretId: string | null
}

/** What `buildConnectionOutputs` takes besides the password: the password is the one thing the panel decides when it knows. */
export type ConnectionDescription = Omit<ConnectionInput, 'password'>

/**
 * The layouts a client enters through nodes of one role: a MongoDB sharded cluster through its `mongos` routers, a Redis Sentinel
 * deployment through its Sentinels.
 */
const ENTRY_ROLES: Readonly<Partial<Record<EngineName, Readonly<Partial<Record<TopologyName, string>>>>>> = {
  MONGODB: { SHARDED: 'mongos' },
  REDIS: { SENTINEL: 'sentinel' }
}

/** The nodes a client is pointed at: those of the entry role where the layout has one and a node is marked with it, otherwise all. */
const clientNodes = ({ engine, topology, nodes }: ConnectionInstance): readonly ConnectionNode[] => {
  const role = ENTRY_ROLES[engine]?.[topology]
  const entries = nodes.filter((node) => node.nodeRole === role)

  return entries.length === 0 ? nodes : entries
}

/**
 * The input of qpanel-common's connection builders, made of what the service answers: the enums in the lower case the library spells
 * them, the nodes a client is pointed at, in the order the service gave them, with their roles, and how the admin chose among them.
 * Nothing else is added, trimmed or reordered here: the builders decide what they can write, and order the nodes `by_role`.
 */
export const describeConnection = (
  { instance, database, user }: ConnectionSource,
  nodeChoice: NodeChoice = 'first'
): ConnectionDescription => ({
  instance: {
    engine: ENGINE_KEY[instance.engine],
    topology: TOPOLOGY_KEY[instance.topology],
    replicaSetName: instance.replicaSetName,
    tls: instance.tls,
    srvHost: instance.srvHost,
    params: instance.params
  },
  nodes: clientNodes(instance).map(({ host, port, position, nodeRole }) => ({ host, port, position, nodeRole })),
  nodeChoice,
  database,
  user: { username: user.username, hostPattern: user.hostPattern, roles: user.roles, authDatabase: user.authDatabase }
})

/**
 * Whether the choice of a node can change anything: ordered by role, some output names other nodes, or names them in another order.
 * It does not with one node, with nodes of one entry role (`mongos`, Sentinels), with a DNS seed list in their place, or where the
 * order by role is the order listed. `false` as well where the library cannot write them by role at all.
 */
export const hasNodeChoice = (source: ConnectionSource): boolean => {
  const outputs = (nodeChoice: NodeChoice) =>
    JSON.stringify(buildConnectionOutputs({ ...describeConnection(source, nodeChoice), password: null }))

  try {
    return outputs('first') !== outputs('by_role')
  } catch {
    return false
  }
}
