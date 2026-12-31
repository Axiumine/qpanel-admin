import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { callsOf, waitForCalls } from '../helpers/calls'
import { cellsOf } from '../helpers/credentials'
import { fill, press } from '../helpers/forms'
import { stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { isoImagesPage, serverHardware } from '../helpers/servers'
import { sshJumpUsers, sshServer } from '../helpers/ssh'

const LISTS = { publicIpv4: ['203.0.113.5', '203.0.113.6'], publicIpv6: ['2001:db8::/64'], privateIpv4: ['10.0.0.5'] }
const NAMES = [
  { address: '203.0.113.5', name: 'web1.example.com' },
  { address: '2001:db8::/64', name: 'six.example.com' }
]

/** The page of `srv-1`, with these lists and these reverse DNS names. */
const open = async () => {
  const stub = stubGraphQL({
    SshServer: sshServer({ ...LISTS, publicReverseDns: NAMES }),
    SshJumpUsers: sshJumpUsers(),
    ServerHardware: serverHardware(1, { publicReverseDns: NAMES }),
    IsoImageOptions: isoImagesPage(),
    UpdateServer: { data: { updateServer: { id: 'srv-1' } } }
  })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('heading', { level: 1, name: 'server-1' })

  return stub
}

const edit = async () => {
  press('Edit server')
  await screen.findByLabelText('Server name')
}

/** The reverse DNS fields of the form, by label. */
const fields = () =>
  screen.queryAllByRole<HTMLInputElement>('textbox', { name: /^Reverse DNS of / }).map((input) => input.labels?.[0]?.textContent)

const sent = async (calls: Parameters<typeof callsOf>[0]) => {
  await waitForCalls(calls, 'UpdateServer', 1)

  return (callsOf(calls, 'UpdateServer')[0]?.variables as { input: { publicReverseDns: unknown } }).input.publicReverseDns
}

describe('the reverse DNS of a server', () => {
  it('is written after each public address that has one, on the server page', async () => {
    await open()

    const table = within(screen.getByRole('table', { name: 'IP addresses' }))
    const lines = table.getAllByRole('rowheader').map((header) => cellsOf(header.closest('tr') as HTMLElement))

    expect(lines).toEqual([
      ['10.0.0.5', 'IPv4', 'Private', '—'],
      ['203.0.113.5', 'IPv4', 'Public', 'web1.example.com'],
      ['203.0.113.6', 'IPv4', 'Public', '—'],
      ['2001:db8::/64', 'IPv6', 'Public', 'six.example.com']
    ])
  })

  it('has a field for each public address, with the saved name, and follows what is typed in the lists', async () => {
    await open()
    await edit()

    expect(fields()).toEqual(['Reverse DNS of 203.0.113.5', 'Reverse DNS of 203.0.113.6', 'Reverse DNS of 2001:db8::/64'])
    expect(screen.getByLabelText('Reverse DNS of 203.0.113.5')).toHaveValue('web1.example.com')
    expect(screen.getByLabelText('Reverse DNS of 203.0.113.6')).toHaveValue('')

    fill('Public IPv4', '203.0.113.7 nonsense 203.0.113.7')
    fill('Public IPv6', '')

    expect(fields()).toEqual(['Reverse DNS of 203.0.113.7'])
  })

  it('sends the names of the public addresses that have one, and none of an address that is gone', async () => {
    const stub = await open()
    await edit()

    fill('Public IPv4', '203.0.113.6')
    fill('Reverse DNS of 203.0.113.6', ' Mail.Example.COM. ')
    press('Save server')

    expect(await sent(stub.calls)).toEqual([
      { address: '203.0.113.6', name: 'mail.example.com' },
      { address: '2001:db8::/64', name: 'six.example.com' }
    ])
  })

  it('refuses a name that is not a host name, naming its address, and sends nothing', async () => {
    const stub = await open()
    await edit()

    const field = (address: string) => screen.getByLabelText(`Reverse DNS of ${address}`)

    // A third address, which has no name at all.
    fill('Public IPv4', '203.0.113.5 203.0.113.6 203.0.113.7')
    fill('Reverse DNS of 203.0.113.6', 'mail')
    // Nothing is said while it is typed: the save says it.
    expect(field('203.0.113.6')).toBeValid()
    press('Save server')

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Enter a host name, such as web1.example.com, for 203.0.113.6.')
    })
    expect(field('203.0.113.6')).toBeInvalid()
    expect(field('203.0.113.5')).toBeValid()
    expect(field('203.0.113.7')).toBeValid()
    expect(field('2001:db8::/64')).toBeValid()
    expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(0)

    // A blank name is none, spaces or not; a second wrong one says so under its own field.
    fill('Reverse DNS of 203.0.113.5', '   ')
    fill('Reverse DNS of 2001:db8::/64', 'six')
    await waitFor(() => {
      expect(field('2001:db8::/64')).toHaveAccessibleDescription(
        'Enter a host name, such as web1.example.com, for 2001:db8::/64.'
      )
    })
    expect(field('203.0.113.5')).toBeValid()
    expect(field('203.0.113.6')).toBeInvalid()
  })
})
