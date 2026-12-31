import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import { DATACENTER_GONE } from '@/datacenters/messages'
import { EMPTY_SERVER, serverToFormInput } from '@/servers/form'
import { EMPTY_HARDWARE } from '@/servers/hardware'
import {
  SERVER_DELETE_UNAVAILABLE,
  SERVER_GONE,
  SERVER_IN_USE,
  SERVER_NAME_TAKEN,
  SERVER_OPTIONS_UNAVAILABLE,
  SERVER_REFUSED,
  SERVER_SAVE_UNAVAILABLE,
  serverCreateFailure,
  serverDeleteFailure,
  SERVERS_LOAD_UNAVAILABLE,
  serverUpdateFailure
} from '@/servers/messages'
import { serverLabel } from '@/servers/options'
import { publicAddresses, SERVER_ADDRESSES_MAX, SERVER_NAME_MAX, serverSchema } from '@/servers/schemas'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })
const issuesOf = (result: ReturnType<typeof serverSchema.safeParse>) =>
  result.error?.issues.map((issue) => [issue.path.join('.'), issue.message])

describe('the server sentences', () => {
  it('are fixed text', () => {
    expect(SERVERS_LOAD_UNAVAILABLE).toBe('Could not load the servers. Try again in a moment.')
    expect(SERVER_GONE).toBe('This server no longer exists. Reload the page.')
    expect(SERVER_REFUSED).toBe('The server was not saved: a value was refused. Check the fields and save again.')
    expect(SERVER_NAME_TAKEN).toBe('This datacenter already has a server of that name. Choose another name.')
    expect(SERVER_SAVE_UNAVAILABLE).toBe('Could not save the server. Try again in a moment.')
    expect(SERVER_IN_USE).toBe(
      'A service or a database node still runs on this server, or another server is reached through it. Move or delete those first.'
    )
    expect(SERVER_DELETE_UNAVAILABLE).toBe('Could not delete the server. Try again in a moment.')
    expect(SERVER_OPTIONS_UNAVAILABLE).toBe('Could not load the servers to choose from. Try again in a moment.')
  })

  it.each([
    ['BAD_USER_INPUT', SERVER_REFUSED],
    ['CONFLICT', SERVER_NAME_TAKEN],
    ['NOT_FOUND', DATACENTER_GONE],
    ['INTERNAL', SERVER_SAVE_UNAVAILABLE]
  ])('say, for a server that is created, %s as its own sentence: a NOT_FOUND is the datacenter', (code, sentence) => {
    expect(serverCreateFailure(coded(code))).toBe(sentence)
  })

  it.each([
    ['BAD_USER_INPUT', SERVER_REFUSED],
    ['CONFLICT', SERVER_NAME_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SERVER_SAVE_UNAVAILABLE]
  ])('say, for a server that is changed, %s as its own sentence: a NOT_FOUND is the server', (code, sentence) => {
    expect(serverUpdateFailure(coded(code))).toBe(sentence)
  })

  it.each([
    ['CONFLICT', SERVER_IN_USE],
    ['NOT_FOUND', SERVER_GONE],
    ['BAD_USER_INPUT', SERVER_DELETE_UNAVAILABLE]
  ])('say, for a delete, %s as its own sentence', (code, sentence) => {
    expect(serverDeleteFailure(coded(code))).toBe(sentence)
  })

  it('say it could not be done when the service cannot be reached, or says nothing', () => {
    expect(serverCreateFailure(unreachable)).toBe(SERVER_SAVE_UNAVAILABLE)
    expect(serverUpdateFailure(undefined)).toBe(SERVER_SAVE_UNAVAILABLE)
    expect(serverDeleteFailure(undefined)).toBe(SERVER_DELETE_UNAVAILABLE)
  })
})

/** What the schema makes of a form with nothing said of the machine. */
const NO_HARDWARE = {
  model: null,
  cpuKind: 'VIRTUAL',
  cpuModel: null,
  cpuCount: null,
  cpuCores: null,
  cpuThreads: null,
  ramGb: null,
  disks: [],
  raidGroups: [],
  networkCards: [],
  gpus: [],
  monthlyPriceCents: null,
  monthlyPriceCurrency: 'EUR',
  renewalMonths: null,
  idIsoImage: null,
  createdOn: null
}
const NO_TEXT = {
  publicIpv4: '',
  publicIpv6: '',
  privateIpv4: '',
  privateIpv6: '',
  floatingIps: '',
  reverseDns: {},
  createdOn: ''
}
const NO_ADDRESS = { publicIpv4: [], publicIpv6: [], privateIpv4: [], privateIpv6: [], floatingIps: [], publicReverseDns: [] }

/** What the schema says of a server whose only filled fields are these. */
const parsed = (fields: Record<string, string | Record<string, string>>) =>
  serverSchema.safeParse({ name: 'web', notes: '', ...NO_TEXT, ...EMPTY_HARDWARE, cpuKind: 'VIRTUAL', ...fields })

describe('serverSchema', () => {
  it('trims the name and the notes, reads blank notes as null and blank address lists as empty', () => {
    expect(parsed({ name: ' web-1 ', notes: ' Rack 3. ' }).data).toEqual({
      name: 'web-1',
      notes: 'Rack 3.',
      ...NO_ADDRESS,
      ...NO_HARDWARE
    })
    expect(parsed({ name: 'web-1', notes: '  ', publicIpv4: ' \n , ' }).data).toEqual({
      name: 'web-1',
      notes: null,
      ...NO_ADDRESS,
      ...NO_HARDWARE
    })
  })

  it('takes a creation date that exists, and no other', () => {
    expect(parsed({ createdOn: '2028-02-29' }).data).toMatchObject({ createdOn: '2028-02-29' })
    expect(issuesOf(parsed({ createdOn: '2027-02-29' }))).toEqual([['createdOn', 'Enter a real date, YYYY-MM-DD.']])
  })

  it('asks for the name, 100 characters at most', () => {
    expect(SERVER_NAME_MAX).toBe(100)
    expect(issuesOf(parsed({ name: ' ' }))).toEqual([['name', 'Enter the server name.']])
    expect(parsed({ name: 'n'.repeat(100) }).success).toBe(true)
    expect(issuesOf(parsed({ name: 'n'.repeat(101) }))).toEqual([['name', 'The name is at most 100 characters.']])
  })

  it('holds the notes to 10000 characters', () => {
    expect(parsed({ notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(parsed({ notes: 'n'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })

  it('reads each address list from lines, spaces and commas, in lower case and the order typed', () => {
    expect(
      parsed({
        publicIpv4: ' 203.0.113.5\n203.0.113.4 ',
        publicIpv6: '2001:DB8::5',
        privateIpv4: '10.0.0.5, 10.0.0.6',
        privateIpv6: 'fd00::1 ::1',
        floatingIps: '203.0.113.9\n2001:db8::9'
      }).data
    ).toMatchObject({
      publicIpv4: ['203.0.113.5', '203.0.113.4'],
      publicIpv6: ['2001:db8::5'],
      privateIpv4: ['10.0.0.5', '10.0.0.6'],
      privateIpv6: ['fd00::1', '::1'],
      floatingIps: ['203.0.113.9', '2001:db8::9']
    })
  })

  it('reads in publicIpv6 an address with a prefix length', () => {
    const typed = [
      '2001:db8:c015:3025::/64',
      '2001:db8::/1',
      '2001:db8::/9',
      '2001:db8::/10',
      '2001:db8::/99',
      '2001:db8::/100',
      '2001:db8::/119',
      '2001:db8::/128'
    ]

    expect(parsed({ publicIpv6: typed.join('\n').toUpperCase() }).data?.publicIpv6).toEqual(typed)
    expect(parsed({ publicIpv6: '2001:db8:: 2001:db8::/64' }).success).toBe(true)
  })

  const IPV4_MESSAGE = 'Enter IPv4 addresses, such as 203.0.113.5.'
  const IPV6_MESSAGE = 'Enter IPv6 addresses, such as 2001:db8::1.'
  const PUBLIC_IPV6_MESSAGE = 'Enter IPv6 addresses, such as 2001:db8::1 or 2001:db8::/64.'
  const EITHER_MESSAGE = 'Enter IP addresses, such as 203.0.113.5 or 2001:db8::1.'

  it.each([
    ['publicIpv4', '2001:db8::5', IPV4_MESSAGE],
    ['publicIpv4', 'localhost', IPV4_MESSAGE],
    ['publicIpv4', '10.0.0.1\n10.0.0.0/8', IPV4_MESSAGE],
    ['publicIpv6', '10.0.0.1', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '10.0.0.0/8', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/0', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/129', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/200', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/064', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/x64', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/64x', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::/64/64', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '/64', PUBLIC_IPV6_MESSAGE],
    ['publicIpv6', '2001:db8::5 2001:DB8::5/128', 'Enter each address once.'],
    ['publicIpv6', '2001:db8::/64 2001:DB8:0::/64', 'Enter each address once.'],
    ['privateIpv6', '2001:db8::/64', IPV6_MESSAGE],
    ['floatingIps', '2001:db8::/64', EITHER_MESSAGE],
    ['privateIpv4', 'fd00::1', IPV4_MESSAGE],
    ['privateIpv4', 'db1.example.test', IPV4_MESSAGE],
    ['privateIpv6', 'localhost', IPV6_MESSAGE],
    ['privateIpv6', '[::1]', IPV6_MESSAGE],
    ['floatingIps', 'localhost', EITHER_MESSAGE],
    ['floatingIps', 'fe80::1%eth0', EITHER_MESSAGE],
    ['publicIpv4', '10.0.0.1 10.0.0.1', 'Enter each address once.'],
    ['floatingIps', 'fd00::1 FD00:0::1', 'Enter each address once.']
  ])('refuses as %s %j', (list, text, message) => {
    expect(issuesOf(parsed({ [list]: text }))).toEqual([[list, message]])
  })

  it('raises a reverse DNS name that is not a host name as a custom issue of the reverse DNS', () => {
    const { error } = parsed({ publicIpv4: '203.0.113.5', reverseDns: { '203.0.113.5': 'mail' } })

    expect(error?.issues.map(({ code, path }) => [code, path])).toEqual([['custom', ['reverseDns']]])
  })

  it('takes 32 addresses in a list and no more', () => {
    const many = (count: number) => Array.from({ length: count }, (_, n) => `10.0.0.${String(n)}`).join('\n')

    expect(SERVER_ADDRESSES_MAX).toBe(32)
    expect(parsed({ privateIpv4: many(32) }).success).toBe(true)
    expect(issuesOf(parsed({ privateIpv4: many(33) }))).toEqual([['privateIpv4', 'Enter at most 32 addresses.']])
  })
})

describe('publicAddresses', () => {
  it('lists each public address typed so far once, and nothing that is not one', () => {
    const ipv4 = '203.0.113.5 nonsense 2001:db8::9 203.0.113.5'
    const ipv6 = '2001:db8::/64 2001:db8::/200 nonsense 203.0.113.6 2001:DB8::1'

    expect(publicAddresses(ipv4, ipv6)).toEqual(['203.0.113.5', '2001:db8::/64', '2001:db8::1'])
  })
})

describe('the server form', () => {
  it('starts empty for a server that does not exist yet', () => {
    expect(EMPTY_SERVER).toEqual({ name: '', notes: '', ...NO_TEXT, ...EMPTY_HARDWARE })
  })

  it('starts on what is saved, a line each address, with a blank where there are no notes', () => {
    expect(
      serverToFormInput({
        name: 'web-1',
        notes: 'Rack 3.',
        createdAt: '2024-05-01T23:59:59.999Z',
        ...NO_ADDRESS,
        disks: [],
        raidGroups: [],
        networkCards: [],
        monthlyPriceCurrency: 'EUR',
        gpus: [],
        publicIpv4: ['203.0.113.5', '203.0.113.4'],
        publicIpv6: ['2001:db8::5', '2001:db8::4'],
        privateIpv4: ['10.0.0.5', '10.0.0.4'],
        privateIpv6: ['fd00::1', 'fd00::2'],
        floatingIps: ['203.0.113.9', '2001:db8::9']
      })
    ).toEqual({
      name: 'web-1',
      notes: 'Rack 3.',
      publicIpv4: '203.0.113.5\n203.0.113.4',
      publicIpv6: '2001:db8::5\n2001:db8::4',
      privateIpv4: '10.0.0.5\n10.0.0.4',
      privateIpv6: 'fd00::1\nfd00::2',
      floatingIps: '203.0.113.9\n2001:db8::9',
      reverseDns: {},
      createdOn: '2024-05-01',
      ...EMPTY_HARDWARE
    })
    const saved = {
      name: 'web-1',
      createdAt: '2026-11-28T09:30:00.000Z',
      ...NO_ADDRESS,
      disks: [],
      raidGroups: [],
      networkCards: [],
      gpus: [],
      monthlyPriceCurrency: 'EUR' as const
    }
    const blank = { name: 'web-1', notes: '', ...NO_TEXT, ...EMPTY_HARDWARE, createdOn: '2026-11-28' }

    expect(serverToFormInput({ ...saved, notes: null })).toEqual(blank)
    expect(serverToFormInput(saved)).toEqual(blank)
  })
})

describe('serverLabel', () => {
  it('names a server with its datacenter', () => {
    expect(serverLabel({ name: 'web-1', datacenterName: 'Falkenstein' })).toBe('web-1 (Falkenstein)')
  })
})
