import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { normalizeDomainName, normalizeServiceHost } from '@/domains/dns'
import { optionalText } from '@/lib/optional'
import { cpuCounts, hardwareShape, optionalDayField } from '@/servers/hardware'

/** The longest server name, as the service holds it (its `SERVER_NAME_MAX`). */
export const SERVER_NAME_MAX = 100

/** The most addresses in one list of a server, as the service holds it (its `SERVER_ADDRESSES_MAX`). */
export const SERVER_ADDRESSES_MAX = 32

const isAddress = (text: string): boolean => text !== 'localhost' && normalizeServiceHost(text) !== null
const isIpv4 = (text: string): boolean => isAddress(text) && !text.includes(':')
const isIpv6 = (text: string): boolean => isAddress(text) && text.includes(':')

/** A prefix length of an IPv6 address: 1 to 128. */
const PREFIX_LENGTH = /^(?:[1-9]\d?|1[01]\d|12[0-8])$/

/** An IPv6 address, alone or with a prefix length (`2001:db8::/64`): a public one takes it, as the service does. */
const isPublicIpv6 = (text: string): boolean => {
  const slash = text.indexOf('/')

  if (slash === -1) return isIpv6(text)

  return isIpv6(text.slice(0, slash)) && PREFIX_LENGTH.test(text.slice(slash + 1))
}

/** An address as the service compares it: an IPv6 one is one however it is written, and alone it is a /128. */
const compared = (entry: string): string => {
  if (!entry.includes(':')) return entry

  const [address, length = '128'] = entry.split('/') as [string, string?]

  return `${new URL(`http://[${address}]`).hostname}/${length}`
}

/** The entries of an address list as typed: one per line (spaces and commas part them as well), in lower case. */
const entriesOf = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[\s,]/u)
    .filter((entry) => entry !== '')

/** The public addresses typed so far that are ones, each once: what a reverse DNS name can be given to. */
export const publicAddresses = (ipv4: string, ipv6: string): string[] => [
  ...new Set([...entriesOf(ipv4).filter(isIpv4), ...entriesOf(ipv6).filter(isPublicIpv6)])
]

/** An address list, typed as `entriesOf` reads it; `takes` says what it holds. */
const addressList = (takes: (address: string) => boolean, message: string) =>
  z.string().transform((text, context) => {
    const addresses = entriesOf(text)

    const refuse = (problem: string) => {
      context.addIssue(problem)
      return z.NEVER
    }

    if (!addresses.every(takes)) return refuse(message)
    if (addresses.length > SERVER_ADDRESSES_MAX) return refuse(`Enter at most ${String(SERVER_ADDRESSES_MAX)} addresses.`)
    if (new Set(addresses.map(compared)).size < addresses.length) return refuse('Enter each address once.')

    return addresses
  })

const ipv4List = addressList(isIpv4, 'Enter IPv4 addresses, such as 203.0.113.5.')
const ipv6List = addressList(isIpv6, 'Enter IPv6 addresses, such as 2001:db8::1.')
const publicIpv6List = addressList(isPublicIpv6, 'Enter IPv6 addresses, such as 2001:db8::1 or 2001:db8::/64.')

/** What is said of a reverse DNS name that is not a host name. */
export const reverseDnsRefused = (address: string): string => `Enter a host name, such as web1.example.com, for ${address}.`

/**
 * The server form, rule for rule what the service reads (its `src/modules/server/input.mts`): the name trimmed, 1 to 100 characters; the
 * notes trimmed, a blank one `null` (which `updateServer` reads as "clear it"). Whether the datacenter has the name already is the
 * service's to say (`CONFLICT`).
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const serverSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter the server name.')
      .max(SERVER_NAME_MAX, `The name is at most ${String(SERVER_NAME_MAX)} characters.`),
    notes: optionalText(NOTE_BODY_MAX),
    /** The day the server was bought; blank leaves it to the service (today for a new one, unchanged otherwise). */
    createdOn: optionalDayField,
    publicIpv4: ipv4List,
    publicIpv6: publicIpv6List,
    privateIpv4: ipv4List,
    privateIpv6: ipv6List,
    floatingIps: addressList(isAddress, 'Enter IP addresses, such as 203.0.113.5 or 2001:db8::1.'),
    /** The reverse DNS name of a public address, by address as typed; blank for none. */
    reverseDns: z.record(z.string(), z.string()),
    ...hardwareShape
  })
  .transform(({ monthlyPrice, reverseDns, ...values }, context) => {
    const counts = cpuCounts(values, context)
    const publicReverseDns: { address: string; name: string }[] = []

    // Only for the addresses of the two public lists: a name typed for one that is gone since is not sent.
    for (const address of [...values.publicIpv4, ...values.publicIpv6]) {
      const text = (reverseDns[address] ?? '').trim()

      if (text === '') continue

      const name = normalizeDomainName(text)

      if (name === null)
        context.addIssue({
          code: 'custom',
          path: ['reverseDns'],
          message: reverseDnsRefused(address)
        })
      else publicReverseDns.push({ address, name })
    }

    return { ...values, ...counts, monthlyPriceCents: monthlyPrice, publicReverseDns }
  })

export type ServerFormInput = z.input<typeof serverSchema>
export type ServerFormValues = z.output<typeof serverSchema>
