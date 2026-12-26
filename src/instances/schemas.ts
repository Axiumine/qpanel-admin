import type { ServerAddresses } from '@axiumine/qpanel-common/connection/defaults'
import { defaultServerAddress } from '@axiumine/qpanel-common/connection/defaults'
import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { normalizeHost } from '@/domains/dns'
import { ENVIRONMENTS } from '@/domains/environment'
import { PORT_MAX, wholeNumberBetween } from '@/domains/schemas'
import { ENGINE_LABEL, ENGINES, hasSrvHost, hasTopology, nameFieldOf, TOPOLOGIES } from '@/instances/engines'
import { optionalText } from '@/lib/optional'

/**
 * The database instance form, rule for rule what the service reads (its `src/modules/dbInstance/input.mts`): the name trimmed, 1 to
 * 100 characters; texts trimmed with a blank one as `null`; hosts in the service's own shape; 1 to 50 nodes, each on a server, with up to 32 host and port pairs of which each part may be left to its
 * default; `params` a flat object of
 * at most 4096 bytes of JSON; a topology the engine has, a `replicaSetName` only on a MongoDB replica set (its name) and on Redis
 * Sentinel (the master's name), and an SRV host only on MongoDB.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`. What this file adds is a
 * sentence beside the field instead of one toast for the whole form.
 */
export const INSTANCE_NAME_MAX = 100
export const INSTANCE_VERSION_MAX = 50
export const REPLICA_SET_NAME_MAX = 100
export const NODE_ROLE_MAX = 100

/** The most nodes one instance has. */
export const NODES_MAX = 50

/** The most host and port pairs one node listens on. */
export const ADDRESSES_MAX = 32

/** What `params` may hold: at most this many bytes of JSON text. */
export const PARAMS_MAX_BYTES = 4096

/** A parameter's key: a letter and then up to 63 letters, digits and underscores. */
const PARAM_KEY = /^[A-Za-z][A-Za-z0-9_]{0,63}$/u

/** What a parameter's value is: text as typed, a number, or yes or no. */
export const PARAM_TYPES = ['text', 'number', 'boolean'] as const

export type ParamType = (typeof PARAM_TYPES)[number]

const KEY_MESSAGE = 'A key starts with a letter and has up to 64 letters, digits or underscores.'
const NUMBER_MESSAGE = 'Enter a number.'
const PORT_MESSAGE = `Enter a port from 1 to ${String(PORT_MAX)}.`
const HOST_MESSAGE = 'Enter a host name or an IP address, with no port or scheme.'

/** What is said of a standalone instance that lists more than one node. */
export const STANDALONE_ONE_NODE = 'A standalone instance has one node: remove the extra ones, or choose another topology.'

/** What is said of a server with no IP address, under its picker and on each blank IP that would need one. */
export const SERVER_HAS_NO_ADDRESS = 'This server has no IP address: write one.'

/** A number as typed, or `null`: blank is not a number, and neither is a value too large to be one. */
const numberOf = (text: string): number | null => {
  const trimmed = text.trim()
  const value = Number(trimmed)

  return trimmed !== '' && Number.isFinite(value) ? value : null
}

/** A parameter as the service takes it: its key, and the value as the type says. */
type ParamEntry = readonly [key: string, value: string | number | boolean]

const paramSchema = z
  .object({ key: z.string().trim().regex(PARAM_KEY, KEY_MESSAGE), type: z.enum(PARAM_TYPES), value: z.string() })
  .transform((row, context): ParamEntry => {
    if (row.type === 'text') return [row.key, row.value]

    if (row.type === 'boolean') return [row.key, row.value === 'true']

    const value = numberOf(row.value)

    if (value === null) {
      context.addIssue({ code: 'custom', message: NUMBER_MESSAGE, path: ['value'] })
      return z.NEVER
    }

    return [row.key, value]
  })

/** A host or a port left blank is `null`: the server's address, the engine's port. */
const addressSchema = z.object({
  host: z
    .string()
    .trim()
    .transform((text, context) => {
      if (text === '') return null

      const host = normalizeHost(text)

      if (host === null) {
        context.addIssue(HOST_MESSAGE)
        return z.NEVER
      }

      return host
    }),
  port: z
    .string()
    .trim()
    .transform((text, context) => {
      if (text === '') return null

      const port = wholeNumberBetween(text, 1, PORT_MAX)

      if (port === null) {
        context.addIssue(PORT_MESSAGE)
        return z.NEVER
      }

      return port
    })
})

/** The servers the nodes' pickers have listed, by id, each with its addresses. */
export type ListedServers = ReadonlyMap<string, ServerAddresses>

/** A node as the form holds it. The datacenter only narrows the list of servers: the service reads it from the server. */
const nodeSchemaFor = (servers: ListedServers) =>
  z
    .object({
      idDatacenter: z.string().min(1, 'Choose the datacenter.'),
      idServer: z.string().min(1, 'Choose the server.'),
      addresses: z.array(addressSchema).max(ADDRESSES_MAX, `A node has at most ${String(ADDRESSES_MAX)} addresses.`),
      nodeRole: optionalText(NODE_ROLE_MAX)
    })
    .transform(({ idDatacenter: _idDatacenter, ...node }, context) => {
      const server = servers.get(node.idServer)

      // The service's own rule: a blank IP is the server's address, so a server with none needs each one written. A server no
      // picker has listed (still loading, or past the first page) is left to the service. Judged before the doubles: a field
      // shows the first thing said of it.
      if (server !== undefined && defaultServerAddress(server) === null) {
        node.addresses.forEach(({ host }, index) => {
          if (host === null) {
            context.addIssue({ code: 'custom', message: SERVER_HAS_NO_ADDRESS, path: ['addresses', index, 'host'] })
          }
        })
      }

      const seen = new Set<string>()

      node.addresses.forEach(({ host, port }, index) => {
        const written = JSON.stringify([host, port])

        if (seen.has(written)) {
          context.addIssue({ code: 'custom', message: 'This address is listed twice.', path: ['addresses', index, 'host'] })
        }

        seen.add(written)
      })

      return node
    })

export type AddressFormInput = z.input<typeof addressSchema>
export type NodeFormInput = z.input<ReturnType<typeof nodeSchemaFor>>
export type NodeFormValues = z.output<ReturnType<typeof nodeSchemaFor>>
export type ParamFormInput = z.input<typeof paramSchema>

/**
 * The instance form. Every cross-field rule is judged together once each field is fine on its own: the topology against the engine, the
 * replica set or master name and the SRV host (each read only where the layout has it, `null` otherwise, whatever a hidden field
 * holds), and the parameters (no key twice, at most 4096 bytes). `environments` holds at least one, in the order of the checkboxes.
 *
 * `servers` is read at each check, not when the schema is built: the form fills it as the pickers' lists arrive.
 */
export const instanceSchemaFor = (servers: ListedServers) =>
  z
    .object({
      engine: z.enum(ENGINES),
      name: z
        .string()
        .trim()
        .min(1, 'Enter the instance name.')
        .max(INSTANCE_NAME_MAX, `The name is at most ${String(INSTANCE_NAME_MAX)} characters.`),
      version: optionalText(INSTANCE_VERSION_MAX),
      topology: z.enum(TOPOLOGIES),
      replicaSetName: z.string().trim(),
      environments: z.array(z.enum(ENVIRONMENTS)).min(1, 'Choose at least one environment.'),
      tls: z.boolean(),
      srvHost: z.string().trim(),
      params: z.array(paramSchema),
      notes: optionalText(NOTE_BODY_MAX),
      nodes: z
        .array(nodeSchemaFor(servers))
        .min(1, 'Add at least one node.')
        .max(NODES_MAX, `An instance has at most ${String(NODES_MAX)} nodes.`)
    })
    .transform((form, context) => {
      const { engine, topology, replicaSetName, srvHost, params, ...rest } = form

      if (!hasTopology(engine, topology)) {
        context.addIssue({
          code: 'custom',
          message: `${ENGINE_LABEL[engine]} has no such topology.`,
          path: ['topology']
        })
      }

      // One node exactly, whatever the engine: the service's own rule. The form says it on the nodes as soon as it is so.
      if (topology === 'STANDALONE' && rest.nodes.length > 1) {
        context.addIssue({ code: 'custom', message: STANDALONE_ONE_NODE, path: ['nodes'] })
      }

      const named = nameFieldOf(engine, topology)

      if (named !== null && replicaSetName.length > REPLICA_SET_NAME_MAX) {
        context.addIssue({
          code: 'custom',
          message: `The ${named.label.toLowerCase()} is at most ${String(REPLICA_SET_NAME_MAX)} characters.`,
          path: ['replicaSetName']
        })
      }

      const typedHost = hasSrvHost(engine) ? srvHost : ''
      const host = normalizeHost(typedHost)

      if (typedHost !== '' && host === null) context.addIssue({ code: 'custom', message: HOST_MESSAGE, path: ['srvHost'] })

      const seen = new Set<string>()

      params.forEach(([key], index) => {
        if (seen.has(key))
          context.addIssue({ code: 'custom', message: 'This key is used twice.', path: ['params', index, 'key'] })

        seen.add(key)
      })

      const flat = Object.fromEntries(params)

      if (new TextEncoder().encode(JSON.stringify(flat)).length > PARAMS_MAX_BYTES) {
        context.addIssue({
          code: 'custom',
          message: `The parameters are at most ${String(PARAMS_MAX_BYTES)} bytes as JSON.`,
          path: ['params']
        })
      }

      return {
        ...rest,
        engine,
        topology,
        replicaSetName: named !== null && replicaSetName !== '' ? replicaSetName : null,
        srvHost: host,
        params: flat
      }
    })

export type InstanceFormInput = z.input<ReturnType<typeof instanceSchemaFor>>
export type InstanceFormValues = z.output<ReturnType<typeof instanceSchemaFor>>
