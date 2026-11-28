import type { ConnectionInput } from '@thedoctorweb_agency/qpanel-common/connection/types'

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
  readonly nodes: readonly { readonly host: string; readonly port: number; readonly position: number }[]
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
 * The input of qpanel-common's connection builders, made of what the service answers: a one-to-one mapping, the enums in the lower case
 * the library spells them. Nothing is added, trimmed or reordered here: the builders decide what they can write.
 */
export const describeConnection = ({ instance, database, user }: ConnectionSource): ConnectionDescription => ({
  instance: {
    engine: ENGINE_KEY[instance.engine],
    topology: TOPOLOGY_KEY[instance.topology],
    replicaSetName: instance.replicaSetName,
    tls: instance.tls,
    srvHost: instance.srvHost,
    params: instance.params
  },
  nodes: instance.nodes,
  database,
  user: { username: user.username, hostPattern: user.hostPattern, roles: user.roles, authDatabase: user.authDatabase }
})
