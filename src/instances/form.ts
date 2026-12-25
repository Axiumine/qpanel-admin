import type { SavedServer } from '@/components/instances/NodeServerFields'
import type { EnvironmentName } from '@/domains/environment'
import type { EngineName, TopologyName } from '@/instances/engines'
import type { AddressFormInput, InstanceFormInput, NodeFormInput, ParamFormInput } from '@/instances/schemas'

/** The engine a new instance starts on: the form always has one, and it is the one that is most often added. */
export const DEFAULT_ENGINE: EngineName = 'POSTGRES'

/** An address that is not filled in: the server's address and the engine's port. */
export const EMPTY_ADDRESS: AddressFormInput = { host: '', port: '' }

/** A node that is not filled in yet: no datacenter, no server, one blank address, no role. */
export const EMPTY_NODE: NodeFormInput = { idDatacenter: '', idServer: '', addresses: [EMPTY_ADDRESS], nodeRole: '' }

/** A parameter that is not filled in yet: a text. */
export const EMPTY_PARAM: ParamFormInput = { key: '', type: 'text', value: '' }

/** The form of an instance that does not exist yet: one empty node, no parameter, no environment chosen, no TLS. */
export const EMPTY_INSTANCE: InstanceFormInput = {
  engine: DEFAULT_ENGINE,
  name: '',
  version: '',
  topology: 'STANDALONE',
  replicaSetName: '',
  environments: [],
  tls: false,
  srvHost: '',
  params: [],
  notes: '',
  nodes: [EMPTY_NODE]
}

/** What a parameter's value is when its type is chosen: a text and a number start empty, a boolean starts on `false`. */
export const defaultParamValue = (type: string): string => (type === 'boolean' ? 'false' : '')

/** The rows of a saved `params` object, each typed by what its value is, in the order the object holds them. */
export const paramsToRows = (params: { readonly [key: string]: string | number | boolean }): ParamFormInput[] =>
  Object.entries(params).map(([key, value]): ParamFormInput => {
    if (typeof value === 'boolean') return { key, type: 'boolean', value: String(value) }

    if (typeof value === 'number') return { key, type: 'number', value: String(value) }

    return { key, type: 'text', value }
  })

/** What a saved instance puts in the form: a blank where it has no version, replica set name, SRV host or notes. */
export const instanceToFormInput = (instance: {
  readonly engine: EngineName
  readonly name: string
  readonly version?: string | null
  readonly topology: TopologyName
  readonly replicaSetName?: string | null
  readonly environments: readonly EnvironmentName[]
  readonly tls: boolean
  readonly srvHost?: string | null
  readonly params: { readonly [key: string]: string | number | boolean }
  readonly notes?: string | null
  readonly nodes: readonly {
    readonly idDatacenter: string
    readonly idServer?: string | null
    readonly addresses: readonly { readonly customHost?: string | null; readonly customPort?: number | null }[]
    readonly nodeRole?: string | null
  }[]
}): InstanceFormInput => ({
  engine: instance.engine,
  name: instance.name,
  version: instance.version ?? '',
  topology: instance.topology,
  replicaSetName: instance.replicaSetName ?? '',
  environments: [...instance.environments],
  tls: instance.tls,
  srvHost: instance.srvHost ?? '',
  params: paramsToRows(instance.params),
  notes: instance.notes ?? '',
  nodes: instance.nodes.map((node) => ({
    idDatacenter: node.idDatacenter,
    idServer: node.idServer ?? '',
    addresses: node.addresses.map(({ customHost, customPort }) => ({
      host: customHost ?? '',
      port: String(customPort ?? '')
    })),
    nodeRole: node.nodeRole ?? ''
  }))
})

/** The servers a saved instance's nodes name, with the datacenter each was saved under: a node with no server adds none. */
export const instanceSavedServers = (
  nodes: readonly { readonly idDatacenter: string; readonly idServer?: string | null; readonly serverName?: string | null }[]
): SavedServer[] =>
  nodes.flatMap(({ idDatacenter, idServer, serverName }) =>
    idServer && serverName ? [{ idDatacenter, id: idServer, label: serverName }] : []
  )

/** The saved server a node's picker stands on: the one with its id in its datacenter, if the saved nodes name it. */
export const savedServerOf = (
  saved: readonly SavedServer[] | undefined,
  idDatacenter: string,
  idServer: string
): SavedServer | undefined => saved?.find((server) => server.id === idServer && server.idDatacenter === idDatacenter)
