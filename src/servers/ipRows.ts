import type { ReverseDns, ServerAddresses } from '@/servers/addresses'
import { SERVER_ADDRESS_GROUPS } from '@/servers/addresses'

export type IpType = 'Public' | 'Private' | 'Floating'

export type IpVersion = 'IPv4' | 'IPv6'

/** One address of a server, as a line of its table of addresses. */
export interface IpRow {
  readonly id: string
  readonly address: string
  readonly version: IpVersion
  readonly type: IpType
  readonly reverseDns: string | null
  /** What the address is ordered by: IPv4 before IPv6, each by its value. */
  readonly order: string
}

const IP_TYPES = { 'Public IPs': 'Public', 'Private IPs': 'Private', 'Floating IPs': 'Floating' } as const

/** The eight groups of an IPv6 address, in decimal, whatever way it was written (`::`, capitals, a trailing IPv4). */
const groupsOf = (address: string): string => {
  const [head, tail] = new URL(`http://[${address}]`).hostname.slice(1, -1).split('::') as [string, string?]
  const written = (part: string) => (part === '' ? [] : part.split(':'))
  const before = written(head)
  const after = written(tail ?? '')
  const zeros = Array<string>(8 - before.length - after.length).fill('0')

  return [...before, ...zeros, ...after].map((group) => Number.parseInt(group, 16)).join('.')
}

/**
 * A text that sorts addresses by their value where runs of digits compare as numbers, as every table of the app sorts its texts: the
 * version, then the parts of the address with a dot between them, then the prefix length of a range.
 */
const orderOf = (entry: string): string => {
  const [address, length = ''] = entry.split('/') as [string, string?]
  const parts = address.includes(':') ? `6.${groupsOf(address)}` : `4.${address}`

  return `${parts}/${length}`
}

/**
 * The addresses of a server, one row for each entry of each of its lists, IPv4 first and then IPv6, each by its value. A reverse DNS
 * name is a public address's: the same address in another list has none.
 */
export const ipRows = (server: ServerAddresses, names: readonly ReverseDns[]): IpRow[] => {
  const nameOf = new Map(names.map(({ address, name }) => [address, name]))
  const rows = SERVER_ADDRESS_GROUPS.flatMap(({ title, lists }) =>
    lists.flatMap(([list]) =>
      server[list].map((address): IpRow => {
        const type = IP_TYPES[title]

        return {
          id: `${list}:${address}`,
          address,
          version: address.includes(':') ? 'IPv6' : 'IPv4',
          type,
          reverseDns: type === 'Public' ? (nameOf.get(address) ?? null) : null,
          order: orderOf(address)
        }
      })
    )
  )

  return rows.sort((first, second) => first.order.localeCompare(second.order, 'en', { numeric: true }))
}
