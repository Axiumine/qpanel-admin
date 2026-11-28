import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { normalizeHost } from '@/domains/dns'
import { ENVIRONMENTS } from '@/domains/environment'
import { PORT_MAX, wholeNumberBetween } from '@/domains/schemas'
import { ENGINE_LABEL, ENGINES, hasReplicaSetName, hasTopology, TOPOLOGIES } from '@/instances/engines'
import { optionalText } from '@/lib/optional'

/**
 * The database instance form, rule for rule what the service reads (its `src/modules/dbInstance/input.mts`): the name trimmed, 1 to
 * 100 characters; texts trimmed with a blank one as `null`; hosts in the service's own shape; 1 to 50 nodes; `params` a flat object of
 * at most 4096 bytes of JSON; a topology the engine has, and a replica set name only on a MongoDB replica set.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`. What this file adds is a
 * sentence beside the field instead of one sentence for the whole form.
 */
export const INSTANCE_NAME_MAX = 100
export const INSTANCE_VERSION_MAX = 50
export const REPLICA_SET_NAME_MAX = 100
export const NODE_ROLE_MAX = 100

/** The most nodes one instance has. */
export const NODES_MAX = 50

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

const nodeSchema = z.object({
  idDatacenter: z.string().min(1, 'Choose the datacenter.'),
  host: z
    .string()
    .trim()
    .min(1, 'Enter the host.')
    .transform((text, context) => {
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
      const port = wholeNumberBetween(text, 1, PORT_MAX)

      if (port === null) {
        context.addIssue(PORT_MESSAGE)
        return z.NEVER
      }

      return port
    }),
  nodeRole: optionalText(NODE_ROLE_MAX)
})

export type NodeFormInput = z.input<typeof nodeSchema>
export type NodeFormValues = z.output<typeof nodeSchema>
export type ParamFormInput = z.input<typeof paramSchema>

/**
 * The instance form. Every cross-field rule is judged together once each field is fine on its own: the topology against the engine, the
 * replica set name (typed only for a MongoDB replica set, `null` otherwise, whatever a hidden field holds), the SRV host, and the
 * parameters (no key twice, at most 4096 bytes). `environment` comes out as `null` for "shared by every environment".
 */
export const instanceSchema = z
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
    environment: z.enum(['', ...ENVIRONMENTS]),
    tls: z.boolean(),
    srvHost: z.string().trim(),
    params: z.array(paramSchema),
    notes: optionalText(NOTE_BODY_MAX),
    nodes: z
      .array(nodeSchema)
      .min(1, 'Add at least one node.')
      .max(NODES_MAX, `An instance has at most ${String(NODES_MAX)} nodes.`)
  })
  .transform((form, context) => {
    const { engine, topology, replicaSetName, environment, srvHost, params, ...rest } = form

    if (!hasTopology(engine, topology)) {
      context.addIssue({
        code: 'custom',
        message: `${ENGINE_LABEL[engine]} has no such topology.`,
        path: ['topology']
      })
    }

    const named = hasReplicaSetName(engine, topology)

    if (named && replicaSetName.length > REPLICA_SET_NAME_MAX) {
      context.addIssue({
        code: 'custom',
        message: `The replica set name is at most ${String(REPLICA_SET_NAME_MAX)} characters.`,
        path: ['replicaSetName']
      })
    }

    const host = srvHost === '' ? null : normalizeHost(srvHost)

    if (srvHost !== '' && host === null) context.addIssue({ code: 'custom', message: HOST_MESSAGE, path: ['srvHost'] })

    const seen = new Set<string>()

    params.forEach(([key], index) => {
      if (seen.has(key)) context.addIssue({ code: 'custom', message: 'This key is used twice.', path: ['params', index, 'key'] })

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
      replicaSetName: named && replicaSetName !== '' ? replicaSetName : null,
      environment: environment === '' ? null : environment,
      srvHost: host,
      params: flat
    }
  })

export type InstanceFormInput = z.input<typeof instanceSchema>
export type InstanceFormValues = z.output<typeof instanceSchema>
