import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { sshServer } from '../helpers/ssh'

/** The page of `srv-1`, with these address lists. */
const open = async (lists: Record<string, string[]> = {}) => {
  stubGraphQL({ SshServer: sshServer(lists) })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('heading', { level: 1, name: 'server-1' })
}

/** The labels and values of a group, a pair each. */
const linesOf = (name: string) =>
  [...within(screen.getByRole('region', { name })).getAllByRole('term')].map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent
  ])

describe('the addresses of the server page', () => {
  it('shows each group that has one, an address a line, and says which family has none', async () => {
    await open({ publicIpv4: ['203.0.113.5', '203.0.113.4'], privateIpv6: ['fd00::1'], floatingIps: ['2001:db8::9'] })

    expect(linesOf('Public IPs')).toEqual([
      ['Public IPv4', '203.0.113.5\n203.0.113.4'],
      ['Public IPv6', 'None']
    ])
    expect(linesOf('Private IPs')).toEqual([
      ['Private IPv4', 'None'],
      ['Private IPv6', 'fd00::1']
    ])
    expect(linesOf('Floating IPs')).toEqual([['Floating IPv4 or IPv6', '2001:db8::9']])
  })

  it('puts an icon before every address list', async () => {
    await open({ publicIpv4: ['203.0.113.5'], privateIpv4: ['10.0.0.5'], floatingIps: ['203.0.113.9'] })

    for (const name of ['Public IPs', 'Private IPs', 'Floating IPs'])
      for (const term of within(screen.getByRole('region', { name })).getAllByRole('term'))
        expect(term.querySelector('svg')).not.toBeNull()
  })

  it('shows no group for a server with no address', async () => {
    await open()

    for (const name of ['Public IPs', 'Private IPs', 'Floating IPs'])
      expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
  })

  it('shows one group alone', async () => {
    await open({ floatingIps: ['203.0.113.9'] })

    expect(screen.getByRole('region', { name: 'Floating IPs' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Public IPs' })).not.toBeInTheDocument()
  })
})
