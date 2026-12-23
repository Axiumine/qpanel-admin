import type { ServerAddresses } from '@/servers/addresses'
import { EMPTY_HARDWARE, type Hardware, hardwareToFormInput } from '@/servers/hardware'
import type { ServerFormInput } from '@/servers/schemas'

/** The form of a server that does not exist yet. */
export const EMPTY_SERVER: ServerFormInput = {
  name: '',
  notes: '',
  publicIpv4: '',
  publicIpv6: '',
  privateIpv4: '',
  privateIpv6: '',
  floatingIps: '',
  ...EMPTY_HARDWARE
}

/** What a saved server puts in the form: a blank where it has no notes, and each address on a line of its own. */
export const serverToFormInput = (
  server: ServerAddresses & Hardware & { readonly name: string; readonly notes?: string | null }
): ServerFormInput => ({
  name: server.name,
  notes: server.notes ?? '',
  publicIpv4: server.publicIpv4.join('\n'),
  publicIpv6: server.publicIpv6.join('\n'),
  privateIpv4: server.privateIpv4.join('\n'),
  privateIpv6: server.privateIpv6.join('\n'),
  floatingIps: server.floatingIps.join('\n'),
  ...hardwareToFormInput(server)
})
