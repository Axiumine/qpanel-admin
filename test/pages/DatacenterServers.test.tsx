import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconKey, IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { DATACENTER_GONE } from '@/datacenters/messages'
import {
  SERVER_DELETE_UNAVAILABLE,
  SERVER_GONE,
  SERVER_IN_USE,
  SERVER_NAME_TAKEN,
  SERVER_REFUSED,
  SERVER_SAVE_UNAVAILABLE,
  SERVERS_LOAD_UNAVAILABLE
} from '@/servers/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { columnsOf } from '../helpers/credentials'
import { datacenterDetail, datacentersPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { held, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectFormCross, expectIconButton, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { isoImagesPage, serverHardware, serverRow, serversPage } from '../helpers/servers'
import { pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'
import { findErrorToast, findToast } from '../helpers/toasts'

/** What the form sends when nothing is said of the machine. */
const NOTHING = {
  publicReverseDns: [],
  model: null,
  cpuKind: 'VIRTUAL',
  cpuModel: null,
  cpuCount: null,
  cpuCores: null,
  cpuThreads: null,
  networkCards: [],
  ramGb: null,
  disks: [],
  raidGroups: [],
  gpus: [],
  monthlyPriceCents: null,
  monthlyPriceCurrency: 'EUR',
  renewalMonths: null,
  idIsoImage: null,
  createdOn: null
}

const TWO = serversPage([serverRow(1, { notes: 'Rack 3.' }), serverRow(2, { createdAt: '2026-11-29T09:30:00.000Z' })])

/** The page of `dc-1`, with its servers: two of them unless `replies` says otherwise. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Datacenter: datacenterDetail(1),
    Servers: TWO,
    IsoImageOptions: isoImagesPage([]),
    ServerHardware: serverHardware(1),
    ...replies
  })
  const rendered = await renderRoute('/datacenters/dc-1')
  await screen.findByRole('region', { name: 'Servers' })

  return { stub, ...rendered }
}

const section = () => within(screen.getByRole('region', { name: 'Servers' }))
const table = () => section().getByRole('table', { name: 'Servers' })
const findTable = () => section().findByRole('table', { name: 'Servers' })
const cells = () =>
  within(table())
    .getAllByRole('row')
    .slice(2)
    .map((row) => [...row.children].map((cell) => cell.textContent))
/** Presses a button of the servers, not one of the datacenter above them. */
const pressHere = (name: string) => {
  fireEvent.click(section().getByRole('button', { name }))
}
/** Types into a filter of the servers, not one of the instances under them. */
const fillHere = (label: string, value: string) => {
  fireEvent.change(section().getByLabelText(label), { target: { value } })
}
const confirmDelete = async () => {
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete server' }))
}

describe('the servers of a datacenter', () => {
  describe('what they show', () => {
    it('shows the CPUs, the RAM, the first disk and what all the disks hold together', async () => {
      const disks = [
        { sizeGb: 512, technology: 'NVME' },
        { sizeGb: 4000, technology: 'HDD' }
      ]
      await open({ Servers: serversPage([serverRow(1, { cpuCount: 8, ramGb: 2048, disks })]) })
      await findTable()

      expect(cells()).toEqual([['—', 'server-1', '8', '2,048 GB', '512 GB NVMe4,512 GB total', '28/11/2026', '']])
    })

    it('counts the disks of the RAID groups with the others', async () => {
      const nvme = { sizeGb: 512, technology: 'NVME' }
      const raidGroups = [{ kind: 'SOFTWARE', level: 'RAID1', disks: [nvme, nvme] }]
      await open({ Servers: serversPage([serverRow(1, { raidGroups })]) })
      await findTable()

      expect(cells()).toEqual([['—', 'server-1', '—', '—', '512 GB NVMe1,024 GB total', '28/11/2026', '']])
    })

    it('shows the picture of the ISO image before the name of a server that has one', async () => {
      const isoImage = { id: 'iso-1', name: 'Debian 13', imageDataUrl: 'data:image/png;base64,AA==' }
      await open({ Servers: serversPage([serverRow(1, { isoImage }), serverRow(2)]) })
      await findTable()

      const picture = screen.getByRole('img', { name: 'Debian 13' })
      expect(picture).toHaveAttribute('src', 'data:image/png;base64,AA==')
      expect(picture).toHaveAttribute('title', 'Debian 13')
      expect(picture.closest('tr')).toHaveTextContent('server-1')
      expect(within(table()).getAllByRole('img')).toHaveLength(1)
    })

    it('says the name of an ISO image that has no picture', async () => {
      const isoImage = { id: 'iso-1', name: 'Debian 13', imageDataUrl: null }
      await open({ Servers: serversPage([serverRow(1, { isoImage })]) })
      await findTable()

      expect(cells()[0]?.[0]).toBe('Debian 13')
      expect(within(table()).queryByRole('img')).not.toBeInTheDocument()
    })

    it('lists them under the details of the datacenter, a line each: the name with its note, and the day it was added', async () => {
      await open()
      await findTable()

      expect(section().getByRole('heading', { level: 2, name: 'Servers' })).toBeInTheDocument()
      expect(columnsOf(table())).toEqual(['ISO image', 'Name', 'CPUs', 'RAM', 'Disks', 'Purchased', 'Actions'])
      expect(cells()).toEqual([
        ['—', 'server-1Rack 3.', '—', '—', '—', '28/11/2026', ''],
        ['—', 'server-2', '—', '—', '—', '29/11/2026', '']
      ])
      expect(section().getByText('Rack 3.')).toHaveClass('italic')
      expect(within(table()).getByText('server-2').parentElement?.children).toHaveLength(1)
      expect(section().queryByText('No servers yet.')).not.toBeInTheDocument()
      expect(section().queryByText('Loading the servers…')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      // No form is open.
      expect(section().queryByRole('group')).not.toBeInTheDocument()
    })

    it('offers the actions as icons, named after the server', async () => {
      await open()
      await findTable()

      expectIconButton(section().getByRole('button', { name: 'Add server' }), 'Add server', IconPlus, 'primary')
      expectIconButton(section().getByRole('button', { name: 'Edit server server-2' }), 'Edit server', IconPen)
      expectIconButton(section().getByRole('button', { name: 'Delete server server-2' }), 'Delete server', IconTrash)
      expectIconButton(section().getByRole('link', { name: 'SSH access of server-2' }), 'SSH access', IconKey)
    })

    it('links each server to its page, by its name and by its key', async () => {
      await open()
      await findTable()

      expect(section().getByRole('link', { name: 'server-2' })).toHaveAttribute('href', '/servers/srv-2')
      expect(section().getByRole('link', { name: 'SSH access of server-2' })).toHaveAttribute('href', '/servers/srv-2')
    })

    it('asks for the first page of the servers of this datacenter, in the order of the service', async () => {
      const { stub } = await open()
      await findTable()

      expect(callsOf(stub.calls, 'Servers')).toHaveLength(1)
      expect(callsOf(stub.calls, 'Servers')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'Servers')[0]?.variables).toStrictEqual({
        idDatacenter: 'dc-1',
        sort: [],
        limit: 25,
        offset: 0
      })
    })

    it('says it is loading until they are read', async () => {
      await open({ Servers: { pending: true } })

      expect(section().getByText('Loading the servers…')).toBeInTheDocument()
      expect(section().queryByRole('table')).not.toBeInTheDocument()
    })

    it('says there are none yet', async () => {
      await open({ Servers: serversPage([]) })

      expect(await section().findByText('No servers yet.')).toBeInTheDocument()
      expect(section().queryByText('Loading the servers…')).not.toBeInTheDocument()
    })

    it('says they could not be read', async () => {
      await open({ Servers: refusedWithCode('INTERNAL', 'a message of the service') })

      expect(await screen.findByRole('alert')).toHaveTextContent(SERVERS_LOAD_UNAVAILABLE)
      expect(section().queryByText('Loading the servers…')).not.toBeInTheDocument()
      expect(section().queryByRole('table')).not.toBeInTheDocument()
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    })

    it('asks the service again each time the page is opened', async () => {
      const { stub, router } = await open({ Datacenters: datacentersPage([]) })
      await findTable()

      fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
      await screen.findByRole('table', { name: 'Datacenters' })
      await router.navigate({ to: '/datacenters/$id', params: { id: 'dc-1' } })

      await waitForCalls(stub.calls, 'Servers', 2)
    })
  })

  describe('sorting and pages', () => {
    it('asks the service for the order of the header pressed, and says it', async () => {
      const { stub } = await open()
      await findTable()
      expect(sortableColumns(table())).toEqual(['ISO image', 'Name', 'CPUs', 'RAM', 'Disks', 'Purchased'])

      pressHeader(table(), 'Purchased')
      await waitForCalls(stub.calls, 'Servers', 2)
      await waitFor(() => {
        expect(sortedColumns(table())).toHaveLength(1)
      })
      pressHeader(table(), 'Name', true)
      await waitForCalls(stub.calls, 'Servers', 3)

      expect(callsOf(stub.calls, 'Servers')[2]?.variables).toMatchObject({
        sort: [
          { field: 'CREATED_AT', direction: 'ASC' },
          { field: 'NAME', direction: 'ASC' }
        ]
      })
    })

    it('turns the page, and starts from the first one again for another order', async () => {
      const { stub } = await open({ Servers: serversPage([serverRow(1)], 60) })
      await findTable()

      pressHere('Next page')
      await waitForCalls(stub.calls, 'Servers', 2)
      expect(callsOf(stub.calls, 'Servers')[1]?.variables).toMatchObject({ offset: 25 })
      await waitFor(() => {
        expect(section().getByText('26–26 of 60')).toBeInTheDocument()
      })
      await findTable()
      pressHeader(table(), 'Name')

      await waitForCalls(stub.calls, 'Servers', 3)
      expect(callsOf(stub.calls, 'Servers')[2]?.variables).toMatchObject({ offset: 0 })
    })
  })

  describe('sorting and filtering by the machine', () => {
    it.each([
      ['ISO image', 'ISO_IMAGE'],
      ['CPUs', 'CPU_COUNT'],
      ['RAM', 'RAM_GB'],
      ['Disks', 'DISK_GB']
    ])('asks the service to sort by %s', async (words, field) => {
      const { stub } = await open()
      await findTable()

      pressHeader(table(), words)

      await waitForCalls(stub.calls, 'Servers', 2)
      expect(callsOf(stub.calls, 'Servers')[1]?.variables).toMatchObject({ sort: [{ field, direction: 'ASC' }] })
    })

    it('asks the service with what is typed in the filters of the columns, once the typing pauses', async () => {
      const { stub } = await open({ Servers: serversPage([serverRow(1)], 60) })
      await findTable()
      pressHere('Next page')
      await waitForCalls(stub.calls, 'Servers', 2)

      fillHere('Filter ISO image', 'debian')
      fillHere('Filter Name', 'web')
      fillHere('Filter CPUs min', '2')
      fillHere('Filter RAM max', '64')
      fillHere('Filter Disks min', '100')
      fillHere('Filter Purchased from', '2026-11-01')

      await waitForCalls(stub.calls, 'Servers', 3)
      expect(callsOf(stub.calls, 'Servers')[2]?.variables).toMatchObject({
        offset: 0,
        filter: {
          isoImage: 'debian',
          name: 'web',
          cpuCount: { min: 2, max: null },
          ramGb: { min: null, max: 64 },
          diskGb: { min: 100, max: null },
          createdAt: { from: '2026-11-01', to: null }
        }
      })
    })
  })

  describe('adding a server', () => {
    const CREATED = { data: { createServer: { id: 'srv-3' } } }

    it('opens an empty form, and closes it on Cancel without sending anything', async () => {
      const { stub } = await open()
      await findTable()

      pressHere('Add server')
      const form = within(section().getByRole('group', { name: 'New server' }))
      expect(form.getByLabelText('Server name')).toHaveValue('')
      expect(form.getByLabelText('Server name')).toHaveFocus()
      expect(form.getByLabelText('Server notes')).toHaveValue('')
      expectSaveButton(form.getByRole('button', { name: 'Save new server' }), 'Save new server')
      expectFormCross(form.getByRole('button', { name: 'Cancel server form' }), 'Cancel server form')
      press('Cancel server form')

      expect(section().queryByRole('group', { name: 'New server' })).not.toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenter', 'Servers'])
    })

    it('asks for the name, and sends nothing', async () => {
      const { stub } = await open()
      pressHere('Add server')

      press('Save new server')

      expect(await screen.findByText('Enter the server name.')).toBeInTheDocument()
      expect(screen.getByLabelText('Server name')).toBeInvalid()
      expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
    })

    it('sends the server with this datacenter, closes the form and reads the servers again', async () => {
      const { stub } = await open({ CreateServer: CREATED, Servers: [TWO, serversPage([serverRow(3, { name: 'db-1' })])] })
      await findTable()
      pressHere('Add server')

      fill('Server name', ' db-1 ')
      fill('CPU type', 'VIRTUAL')
      fill('Server notes', ' ')
      press('Save new server')

      expect(await section().findByText('db-1')).toBeInTheDocument()
      expect(section().queryByRole('group', { name: 'New server' })).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateServer')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'CreateServer')[0]?.variables).toStrictEqual({
        input: {
          idDatacenter: 'dc-1',
          name: 'db-1',
          notes: null,
          publicIpv4: [],
          publicIpv6: [],
          privateIpv4: [],
          privateIpv6: [],
          floatingIps: [],
          ...NOTHING
        }
      })
      expect(callsOf(stub.calls, 'Servers')).toHaveLength(2)
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', SERVER_REFUSED],
      ['a name that is taken', 'CONFLICT', SERVER_NAME_TAKEN],
      ['a datacenter that is gone', 'NOT_FOUND', DATACENTER_GONE],
      ['any other refusal', 'INTERNAL', SERVER_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      const { stub } = await open({ CreateServer: refusedWithCode(code, 'a message of the service') })
      pressHere('Add server')

      fill('Server name', 'db-1')
      fill('CPU type', 'VIRTUAL')
      press('Save new server')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Server name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Server name')).toHaveValue('db-1')
      expect(callsOf(stub.calls, 'Servers')).toHaveLength(1)
    })
  })

  describe('editing a server', () => {
    it('takes the address lists in their groups, and sends what was saved with what was typed', async () => {
      const saved = serverRow(1, { publicIpv4: ['203.0.113.5', '203.0.113.4'], floatingIps: ['2001:db8::9'] })
      const { stub } = await open({ UpdateServer: { data: { updateServer: { id: 'srv-1' } } }, Servers: serversPage([saved]) })
      await findTable()
      pressHere('Edit server server-1')
      await screen.findByLabelText('Server name')
      const form = within(section().getByRole('group', { name: 'Server server-1' }))

      expect(within(form.getByRole('group', { name: 'Public IPs' })).getByLabelText('Public IPv4')).toHaveValue(
        '203.0.113.5\n203.0.113.4'
      )
      expect(within(form.getByRole('group', { name: 'Public IPs' })).getByLabelText('Public IPv6')).toHaveValue('')
      expect(within(form.getByRole('group', { name: 'Private IPs' })).getByLabelText('Private IPv4')).toHaveAttribute(
        'placeholder',
        'One address per line'
      )
      expect(within(form.getByRole('group', { name: 'Floating IPs' })).getByLabelText('Floating IPv4 or IPv6')).toHaveValue(
        '2001:db8::9'
      )
      fill('Private IPv4', '10.0.0.5')
      fill('Private IPv6', 'fd00::1')
      press('Save server')

      await waitForCalls(stub.calls, 'UpdateServer', 1)
      expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toStrictEqual({
        id: 'srv-1',
        input: {
          name: 'server-1',
          notes: null,
          publicIpv4: ['203.0.113.5', '203.0.113.4'],
          publicIpv6: [],
          privateIpv4: ['10.0.0.5'],
          privateIpv6: ['fd00::1'],
          floatingIps: ['2001:db8::9'],
          ...NOTHING,
          createdOn: '2026-11-28'
        }
      })
    })

    it('starts on the day the server was created, and sends the one typed', async () => {
      const { stub } = await open({ UpdateServer: { data: { updateServer: { id: 'srv-1' } } } })
      await findTable()
      pressHere('Edit server server-1')

      expect(await screen.findByLabelText('Purchase date')).toHaveValue('2026-11-28')
      fill('Purchase date', '2020-01-31')
      press('Save server')

      await waitForCalls(stub.calls, 'UpdateServer', 1)
      expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toMatchObject({ input: { createdOn: '2020-01-31' } })
    })

    it('says beside the field why an address list is refused, and sends nothing', async () => {
      const { stub } = await open()
      pressHere('Add server')

      fill('Server name', 'db-1')
      fill('CPU type', 'VIRTUAL')
      fill('Public IPv4', 'fd00::1')
      press('Save new server')

      expect(await screen.findByText('Enter IPv4 addresses, such as 203.0.113.5.')).toBeInTheDocument()
      expect(screen.getByLabelText('Public IPv4')).toBeInvalid()
      expect(callsOf(stub.calls, 'CreateServer')).toHaveLength(0)
    })

    const UPDATED = { data: { updateServer: { id: 'srv-1' } } }

    it('opens a form on what is saved, and starts again on another server', async () => {
      await open({ ServerHardware: [serverHardware(1), serverHardware(2)] })
      await findTable()

      pressHere('Edit server server-1')
      await screen.findByLabelText('Server name')
      const first = within(section().getByRole('group', { name: 'Server server-1' }))
      expect(first.getByLabelText('Server name')).toHaveValue('server-1')
      expect(first.getByLabelText('Server notes')).toHaveValue('Rack 3.')
      expectSaveButton(first.getByRole('button', { name: 'Save server' }), 'Save server')
      fill('Server name', 'changed')
      fill('CPU type', 'VIRTUAL')
      pressHere('Edit server server-2')

      expect(section().queryByRole('group', { name: 'Server server-1' })).not.toBeInTheDocument()
      expect(await screen.findByLabelText('Server name')).toHaveValue('server-2')
      expect(screen.getByLabelText('Server notes')).toHaveValue('')
    })

    it('has one form open at a time', async () => {
      await open()
      await findTable()

      pressHere('Add server')
      pressHere('Edit server server-1')
      expect(section().queryByRole('group', { name: 'New server' })).not.toBeInTheDocument()
      pressHere('Add server')

      expect(section().queryByRole('group', { name: 'Server server-1' })).not.toBeInTheDocument()
      expect(screen.getByLabelText('Server name')).toHaveValue('')
    })

    it('closes on Cancel without sending anything', async () => {
      const { stub } = await open()
      await findTable()
      pressHere('Edit server server-1')
      await screen.findByLabelText('Server name')

      press('Cancel server form')

      expect(screen.queryByLabelText('Server name')).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(0)
    })

    it('sends every field with the id of the server, closes the form and reads the servers again', async () => {
      const { stub } = await open({ UpdateServer: UPDATED, Servers: [TWO, serversPage([serverRow(1, { name: 'renamed' })])] })
      await findTable()
      pressHere('Edit server server-1')
      await screen.findByLabelText('Server name')

      fill('Server name', 'renamed')
      fill('CPU type', 'VIRTUAL')
      fill('Server notes', '')
      press('Save server')

      await waitFor(() => {
        expect(cells()).toEqual([['—', 'renamed', '—', '—', '—', '28/11/2026', '']])
      })
      expect(screen.queryByLabelText('Server name')).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateServer')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toStrictEqual({
        id: 'srv-1',
        input: {
          name: 'renamed',
          notes: null,
          publicIpv4: [],
          publicIpv6: [],
          privateIpv4: [],
          privateIpv6: [],
          floatingIps: [],
          ...NOTHING,
          createdOn: '2026-11-28'
        }
      })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', SERVER_REFUSED],
      ['a name that is taken', 'CONFLICT', SERVER_NAME_TAKEN],
      ['a server that is gone', 'NOT_FOUND', SERVER_GONE],
      ['any other refusal', 'INTERNAL', SERVER_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await open({ UpdateServer: refusedWithCode(code, 'a message of the service') })
      await findTable()
      pressHere('Edit server server-1')
      await screen.findByLabelText('Server name')

      press('Save server')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Server name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.getByLabelText('Server name')).toHaveValue('server-1')
    })
  })

  describe('deleting a server', () => {
    const ask = async (replies: GraphQLReplies = {}) => {
      const opened = await open(replies)
      await findTable()
      pressHere('Delete server server-1')

      return opened
    }

    it('asks first, names the server, and sends nothing when the admin cancels', async () => {
      const { stub } = await ask()

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this server?' })
      expect(dialog).toHaveTextContent('server-1 will be deleted. This cannot be undone.')
      expectDeleteAnswers(dialog, 'Delete server')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenter', 'Servers'])
    })

    it('deletes on confirmation, says so, and reads the servers again', async () => {
      const { stub } = await ask({
        DeleteServer: { data: { deleteServer: true } },
        Servers: [TWO, serversPage([serverRow(2)])]
      })

      await confirmDelete()

      await findToast('Deleted server-1.')
      await waitFor(() => {
        expect(cells()).toHaveLength(1)
      })
      expect(callsOf(stub.calls, 'DeleteServer')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'srv-1' }
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it.each([
      ['a server a service still runs on', 'CONFLICT', SERVER_IN_USE],
      ['a server that is gone', 'NOT_FOUND', SERVER_GONE],
      ['any other refusal', 'INTERNAL', SERVER_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and leaves the servers alone', async (_label, code, sentence) => {
      const { stub } = await ask({ DeleteServer: refusedWithCode(code, 'a message of the service') })

      await confirmDelete()

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'Servers')).toHaveLength(1)
    })

    it.each([
      ['Add server', 'Add server'],
      ['the pen of a server', 'Edit server server-2']
    ])('drops the sentence of a refusal when a form is opened with %s', async (_label, button) => {
      await ask({ DeleteServer: refusedWithCode('CONFLICT', 'x') })
      await confirmDelete()
      await screen.findByRole('alert')

      pressHere(button)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('drops the sentence of a refusal when the next delete works', async () => {
      await ask({ DeleteServer: [refusedWithCode('CONFLICT', 'x'), { data: { deleteServer: true } }] })
      await confirmDelete()
      await screen.findByRole('alert')

      pressHere('Delete server server-1')
      await confirmDelete()

      await findToast('Deleted server-1.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})

describe('a form opened while another is being saved', () => {
  it('stays, with what was typed in it, when the save ends', async () => {
    const saving = held()
    const { stub } = await open({ UpdateServer: { data: { updateServer: { id: 'srv-1' } }, gate: saving.gate } })
    await findTable()
    pressHere('Edit server server-1')
    await screen.findByLabelText('Server name')
    press('Save server')
    await waitFor(() => {
      expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(1)
    })
    pressHere('Add server')
    fill('Server name', 'half typed')
    fill('CPU type', 'VIRTUAL')

    saving.release()

    await waitFor(() => {
      expect(callsOf(stub.calls, 'Servers')).toHaveLength(2)
    })
    expect(screen.getByLabelText('Server name')).toHaveValue('half typed')
    expect(screen.queryByRole('button', { name: 'Save server' })).not.toBeInTheDocument()
  })
})

describe('a refused save of a form that is no longer open', () => {
  it('is said in a toast, so that it is not taken for a done one', async () => {
    const saving = held()
    const { stub } = await open({
      UpdateServer: { ...refusedWithCode('INTERNAL', 'a message of the service'), gate: saving.gate }
    })
    await findTable()
    pressHere('Edit server server-1')
    await screen.findByLabelText('Server name')
    press('Save server')
    await waitFor(() => {
      expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(1)
    })
    pressHere('Add server')
    expect(screen.queryByText(SERVER_SAVE_UNAVAILABLE)).not.toBeInTheDocument()

    saving.release()

    expect(await screen.findByText(`Earlier action not done. ${SERVER_SAVE_UNAVAILABLE}`)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'New server' })).not.toHaveTextContent(SERVER_SAVE_UNAVAILABLE)
  })
})
