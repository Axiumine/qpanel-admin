import type { SshHostDescription } from '@axiumine/qpanel-common/connection/ssh'
import { buildSshOutputs, knownHostsLines } from '@axiumine/qpanel-common/connection/ssh'
import type { ConnectionOutput } from '@axiumine/qpanel-common/connection/types'
import type { SshServerQuery } from '@gql/adminResource/graphql'

import { CATALOGUE_METHOD } from '@/ssh/logins'

export type SshServer = SshServerQuery['server']
export type SshEndpoint = NonNullable<SshServer['sshEndpoint']>
export type SshUser = SshServer['sshUsers'][number]
export type SshKey = SshUser['keys'][number]
export type SshAddress = SshServer['sshAddresses'][number]
export type SshHostKey = SshServer['sshHostKeys'][number]
type KnockPort = SshEndpoint['knockSequence'][number]

const knocks = (ports: readonly KnockPort[]): SshHostDescription['knockSequence'] =>
  ports.map(({ port, protocol }) => ({ port, protocol: protocol === 'TCP' ? ('tcp' as const) : ('udp' as const) }))

/** Where the key files of a user are on the machine that runs the command: those whose place is written down. */
const locationsOf = (keys: readonly Pick<SshKey, 'location'>[]): string[] =>
  keys.flatMap((key) => (key.location ? [key.location] : []))

/**
 * The commands that log `user` in to `server` (the library's `buildSshOutputs`: the knocks, `ssh` for each way to log in, the
 * `~/.ssh/config` block), through the hosts of its route. ⚠️ None of them holds a secret. `null` when the library can write none.
 */
export const sshOutputs = (name: string, endpoint: SshEndpoint, user: SshUser): ConnectionOutput[] | null => {
  const target: SshHostDescription = {
    name,
    host: endpoint.host,
    port: endpoint.port,
    username: user.username,
    keyLocations: locationsOf(user.keys),
    // A shared identity logs the user in as a key of their own does; the library names a file once.
    identityLocations: locationsOf(user.identities),
    knockSequence: knocks(endpoint.knockSequence),
    knockCloseSequence: knocks(endpoint.knockCloseSequence),
    knockDelayMs: endpoint.knockDelayMs ?? null
  }
  const jumps = endpoint.jumps.map((hop) => ({
    name: hop.serverName,
    host: hop.host,
    port: hop.port,
    username: hop.username,
    keyLocations: hop.keyLocations,
    knockSequence: knocks(hop.knockSequence),
    knockCloseSequence: knocks(hop.knockCloseSequence),
    knockDelayMs: hop.knockDelayMs ?? null
  }))

  try {
    return buildSshOutputs({
      target,
      jumps,
      logins: user.logins.map(({ methods }) => methods.map((method) => CATALOGUE_METHOD[method]))
    })
  } catch {
    // The library refuses what it cannot write safely, with a message that quotes nothing: the page says its own sentence.
    return null
  }
}

/**
 * The lines of `~/.ssh/known_hosts` that make `ssh` trust these host keys at these addresses (the library's `knownHostsLines`): one for
 * each key, naming every address. None without an address or a key; `null` when the library can write none.
 */
export const knownHosts = (
  hosts: readonly Pick<SshAddress, 'host' | 'port'>[],
  keys: readonly SshHostKey[]
): string[] | null => {
  try {
    return knownHostsLines({
      hosts: hosts.map(({ host, port }) => ({ host, port })),
      publicKeys: keys.map(({ publicKey }) => publicKey)
    })
  } catch {
    return null
  }
}
