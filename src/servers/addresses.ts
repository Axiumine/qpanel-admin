/**
 * The address lists of a server, as the service names them: public and private ones by family, and floating ones of either. In
 * the groups and the order the form and the server page show them.
 */
export const SERVER_ADDRESS_GROUPS = [
  {
    title: 'Public IPs',
    lists: [
      ['publicIpv4', 'Public IPv4'],
      ['publicIpv6', 'Public IPv6']
    ]
  },
  {
    title: 'Private IPs',
    lists: [
      ['privateIpv4', 'Private IPv4'],
      ['privateIpv6', 'Private IPv6']
    ]
  },
  { title: 'Floating IPs', lists: [['floatingIps', 'Floating IPv4 or IPv6']] }
] as const

export type ServerAddressList = (typeof SERVER_ADDRESS_GROUPS)[number]['lists'][number][0]

/** A server's address lists, as the service answers them. */
export type ServerAddresses = Readonly<Record<ServerAddressList, readonly string[]>>

/** The reverse DNS name of one public address, as the service answers it. */
export interface ReverseDns {
  readonly address: string
  readonly name: string
}
