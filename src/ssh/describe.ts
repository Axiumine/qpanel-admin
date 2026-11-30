import { formatKnockPort } from '@thedoctorweb_agency/qpanel-common/catalogues/ssh'

import type { SshEndpoint } from '@/ssh/outputs'

/** A knock sequence in words, its ports in the order they are knocked: `7000/tcp → 8000/udp`. */
export const describeKnock = (ports: SshEndpoint['knockSequence']): string =>
  ports.map(({ port, protocol }) => formatKnockPort({ port, protocol: protocol === 'TCP' ? 'tcp' : 'udp' })).join(' → ')

/** A host passed through, as `user@host:port`, an IPv6 address in brackets. */
export const describeHop = ({ username, host, port }: SshEndpoint['jumps'][number]): string =>
  `${username}@${host.includes(':') ? `[${host}]` : host}:${String(port)}`
