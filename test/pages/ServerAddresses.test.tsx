import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { cellsOf, columnsOf } from '../helpers/credentials'
import { fill } from '../helpers/forms'
import { stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { pressHeader, sortableColumns } from '../helpers/sorting'
import { sshServer } from '../helpers/ssh'

/** The page of `srv-1`, with these address lists. */
const open = async (lists: Record<string, unknown> = {}) => {
  stubGraphQL({ SshServer: sshServer(lists) })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('heading', { level: 1, name: 'server-1' })
}

const section = () => within(screen.getByRole('region', { name: 'IP addresses' }))
const table = () => section().getByRole('table', { name: 'IP addresses' })

/** What each line of the table says, cell by cell. */
const lines = () =>
  within(table())
    .getAllByRole('rowheader')
    .map((header) => cellsOf(header.closest('tr') as HTMLElement))

describe('the addresses of the server page', () => {
  it('lists every address of every list, IPv4 first and then IPv6, each by its value', async () => {
    await open({
      publicIpv4: ['203.0.113.10', '203.0.113.9'],
      publicIpv6: ['2001:db8::/64'],
      privateIpv4: ['10.0.0.5'],
      privateIpv6: ['fd00::1'],
      floatingIps: ['2001:db8::9']
    })

    expect(columnsOf(table())).toEqual(['IP address', 'Version', 'Type', 'Reverse DNS'])
    expect(sortableColumns(table())).toEqual(['IP address', 'Version', 'Type', 'Reverse DNS'])
    expect(lines()).toEqual([
      ['10.0.0.5', 'IPv4', 'Private', '—'],
      ['203.0.113.9', 'IPv4', 'Public', '—'],
      ['203.0.113.10', 'IPv4', 'Public', '—'],
      ['2001:db8::/64', 'IPv6', 'Public', '—'],
      ['2001:db8::9', 'IPv6', 'Floating', '—'],
      ['fd00::1', 'IPv6', 'Private', '—']
    ])
  })

  it('writes the reverse DNS name beside the public address alone, not beside the same address in another list', async () => {
    const address = '203.0.113.5'
    await open({
      publicIpv4: [address],
      floatingIps: [address],
      publicReverseDns: [{ address, name: 'web1.example.com' }]
    })

    expect(lines()).toEqual([
      [address, 'IPv4', 'Public', 'web1.example.com'],
      [address, 'IPv4', 'Floating', '—']
    ])
  })

  it('puts an icon before every type', async () => {
    await open({ publicIpv4: ['203.0.113.5'], privateIpv4: ['10.0.0.5'], floatingIps: ['203.0.113.9'] })

    for (const header of within(table()).getAllByRole('rowheader'))
      expect(header.closest('tr')?.querySelector('svg')).not.toBeNull()
  })

  it('orders an IPv6 address written with all its groups among the shortened ones', async () => {
    await open({ publicIpv6: ['2001:db8:1:2:3:4:5:6', '2001:db8::2', 'fd00::1'] })

    expect(lines().map(([address]) => address)).toEqual(['2001:db8::2', '2001:db8:1:2:3:4:5:6', 'fd00::1'])
  })

  it('filters by what is typed in a column', async () => {
    await open({ publicIpv4: ['203.0.113.5'], privateIpv4: ['10.0.0.5'] })

    fill('Filter IP address', '10.0')

    expect(lines().map(([address]) => address)).toEqual(['10.0.0.5'])
  })

  it('sorts by the value of the address when its header is pressed', async () => {
    await open({ publicIpv4: ['203.0.113.10', '203.0.113.9'] })

    pressHeader(table(), 'IP address')
    pressHeader(table(), 'IP address')

    expect(lines().map(([address]) => address)).toEqual(['203.0.113.10', '203.0.113.9'])
  })

  it('says so for a server with no address', async () => {
    await open()

    expect(section().getByText('No IP address.')).toBeInTheDocument()
    expect(section().queryByRole('table')).not.toBeInTheDocument()
  })
})
