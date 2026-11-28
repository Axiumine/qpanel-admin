import type { EnvironmentName } from '@/domains/environment'
import type { EngineName, TopologyName } from '@/instances/engines'
import type { InstanceFormInput, NodeFormInput, ParamFormInput } from '@/instances/schemas'

/** The engine a new instance starts on: the form always has one, and it is the one that is most often added. */
export const DEFAULT_ENGINE: EngineName = 'POSTGRES'

/** A node that is not filled in yet: no datacenter, no host, no port, no role. */
export const EMPTY_NODE: NodeFormInput = { idDatacenter: '', host: '', port: '', nodeRole: '' }

/** A parameter that is not filled in yet: a text. */
export const EMPTY_PARAM: ParamFormInput = { key: '', type: 'text', value: '' }

/** The form of an instance that does not exist yet: one empty node, no parameter, shared by every environment, no TLS. */
export const EMPTY_INSTANCE: InstanceFormInput = {
  engine: DEFAULT_ENGINE,
  name: '',
  version: '',
  topology: 'STANDALONE',
  replicaSetName: '',
  environment: '',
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

/** What a saved instance puts in the form: a blank where it has no version, replica set name, environment, SRV host or notes. */
export const instanceToFormInput = (instance: {
  readonly engine: EngineName
  readonly name: string
  readonly version?: string | null
  readonly topology: TopologyName
  readonly replicaSetName?: string | null
  readonly environment?: EnvironmentName | null
  readonly tls: boolean
  readonly srvHost?: string | null
  readonly params: { readonly [key: string]: string | number | boolean }
  readonly notes?: string | null
  readonly nodes: readonly {
    readonly idDatacenter: string
    readonly host: string
    readonly port: number
    readonly nodeRole?: string | null
  }[]
}): InstanceFormInput => ({
  engine: instance.engine,
  name: instance.name,
  version: instance.version ?? '',
  topology: instance.topology,
  replicaSetName: instance.replicaSetName ?? '',
  environment: instance.environment ?? '',
  tls: instance.tls,
  srvHost: instance.srvHost ?? '',
  params: paramsToRows(instance.params),
  notes: instance.notes ?? '',
  nodes: instance.nodes.map((node) => ({
    idDatacenter: node.idDatacenter,
    host: node.host,
    port: String(node.port),
    nodeRole: node.nodeRole ?? ''
  }))
})
