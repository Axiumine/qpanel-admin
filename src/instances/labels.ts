import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL } from '@/domains/environment'
import { countOf } from '@/lib/format'

/** The environments of an instance as a person reads them, in the order the service answers them. */
export const environmentsText = (environments: readonly EnvironmentName[]): string =>
  environments.map((name) => ENVIRONMENT_LABEL[name]).join(', ')

/** The datacenter of a node, as the service answers it. */
interface NodeDatacenter {
  readonly idDatacenter: string
  readonly datacenterName: string
}

/**
 * The datacenters an instance runs in, by name, each once, in the order of the nodes that are first in them. They are told apart by id:
 * two that share a name are two, and the name is said twice.
 */
export const datacentersText = (nodes: readonly NodeDatacenter[]): string =>
  [...new Map(nodes.map((node) => [node.idDatacenter, node.datacenterName])).values()].join(', ')

/** How many nodes an instance has, for a table cell. */
export const nodesText = (count: number): string => countOf(count, 'node')

/** A host and a port as one text, an IPv6 address in brackets. */
export const addressText = ({ host, port }: { readonly host: string; readonly port: number }): string =>
  `${host.includes(':') ? `[${host}]` : host}:${String(port)}`

/** Every address a node listens on, the one connections use first. */
export const addressesText = (addresses: readonly { readonly host: string; readonly port: number }[]): string =>
  addresses.map(addressText).join(', ')
