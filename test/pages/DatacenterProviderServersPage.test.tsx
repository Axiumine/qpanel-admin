import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { PROVIDER_GONE, PROVIDER_LOAD_UNAVAILABLE } from '@/datacenters/providerMessages'
import { SERVERS_LOAD_UNAVAILABLE } from '@/servers/messages'

import { columnsOf } from '../helpers/credentials'
import { datacenterProviderDetail, datacenterProvidersPage } from '../helpers/datacenters'
import { type GraphQLReplies, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { instanceRows, instancesPage } from '../helpers/instances'
import { describeListFiltering } from '../helpers/listFiltering'
import { itWalksThePages } from '../helpers/listPaging'
import { describeListSorting } from '../helpers/listSorting'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'
import { serverRow, serversPage } from '../helpers/servers'

const { listCalls, table, rowOf, names } = listTable('Servers', 'ProviderServers')

const PATH = '/datacenter-providers/prov-1/servers'

const inDatacenter = (number: number, overrides: Record<string, unknown> = {}) =>
  serverRow(number, { idDatacenter: `dc-${String(number)}`, datacenterName: `Datacenter ${String(number)}`, ...overrides })

// The instances are left unanswered unless a test is about them, so that the one table on the page is that of the servers.
const stubPage = (replies: GraphQLReplies) =>
  stubGraphQL({ DatacenterProvider: datacenterProviderDetail(1), DbInstances: { pending: true }, ...replies })

const open = async (replies: GraphQLReplies) => {
  const stub = stubPage(replies)
  await renderRoute(PATH)
  await screen.findByRole('table', { name: 'Servers' })

  return stub
}

describe('the servers of a datacenter provider', () => {
  it('names the provider and asks for the first page of its servers, in the default order', async () => {
    const stub = await open({ ProviderServers: serversPage([inDatacenter(1), inDatacenter(2)]) })

    expect(screen.getByRole('heading', { level: 1, name: 'Servers of Provider 1' })).toBeInTheDocument()
    // The ISO image comes first, which none of these has.
    expect(names()).toEqual(['—', '—'])
    expect(rowOf('server-1')).toBeInTheDocument()
    expect(rowOf('server-2')).toBeInTheDocument()
    expect(screen.queryByText('Loading the servers…')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
    expect(listCalls(stub.calls)[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      variables: { idDatacenterProvider: 'prov-1', sort: [], limit: 25, offset: 0 }
    })
    expect(stub.calls.find((call) => call.operationName === 'DatacenterProvider')?.variables).toEqual({ id: 'prov-1' })
  })

  it('asks for the provider again each time it is opened, and never answers from the cache', async () => {
    const stub = stubGraphQL({
      DatacenterProvider: [datacenterProviderDetail(1), datacenterProviderDetail(1, { name: 'Renamed' })],
      ProviderServers: serversPage([]),
      DbInstances: { pending: true },
      DatacenterProviders: datacenterProvidersPage([])
    })
    const { router } = await renderRoute(PATH)
    await screen.findByRole('heading', { level: 1, name: 'Servers of Provider 1' })

    await act(() => router.navigate({ to: '/settings/datacenter-providers' }))
    await act(() => router.navigate({ to: '/datacenter-providers/$id/servers', params: { id: 'prov-1' } }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Servers of Renamed' })).toBeInTheDocument()
    expect(stub.calls.filter((call) => call.operationName === 'DatacenterProvider')).toHaveLength(2)
  })

  it('shows each server with its note, its datacenter and the created day, linked to both pages', async () => {
    await open({ ProviderServers: serversPage([inDatacenter(1, { notes: 'rack 3' })]) })

    expect(columnsOf(table())).toEqual(['ISO image', 'Name', 'Datacenter', 'CPUs', 'RAM', 'Disks', 'Purchased', 'Actions'])
    expect(
      within(rowOf('server-1'))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['—', 'server-1rack 3', 'Datacenter 1', '—', '—', '—', '28/11/2026', ''])
    expect(screen.getByRole('link', { name: 'server-1' })).toHaveAttribute('href', '/servers/srv-1')
    expect(screen.getByRole('link', { name: 'Datacenter 1' })).toHaveAttribute('href', '/datacenters/dc-1')
  })

  it('edits, deletes and opens the SSH access of a server from its line', async () => {
    const stub = await open({
      ProviderServers: serversPage([inDatacenter(1)]),
      DeleteServer: { data: { deleteServer: true } }
    })

    expect(screen.getByRole('link', { name: 'SSH access of server-1' })).toHaveAttribute('href', '/servers/srv-1')
    expect(screen.getByRole('button', { name: 'Edit server server-1' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete server server-1' }))
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete server' }))

    await waitFor(() => {
      expect(listCalls(stub.calls)).toHaveLength(2)
    })
  })

  it('lists the instances with a node in a datacenter of the provider under the servers', async () => {
    const stub = await open({ ProviderServers: serversPage([]), DbInstances: instancesPage(instanceRows(1, 2)) })
    const instances = within(screen.getByRole('region', { name: 'Instances' }))

    expect(await instances.findByRole('link', { name: 'Instance 2' })).toHaveAttribute('href', '/instances/ins-2')
    expect(stub.calls.find((call) => call.operationName === 'DbInstances')?.variables).toStrictEqual({
      idDatacenterProvider: 'prov-1',
      sort: [],
      limit: 25,
      offset: 0
    })
  })

  it('says it is loading the provider until it is read', async () => {
    stubPage({ DatacenterProvider: { pending: true }, ProviderServers: serversPage([]) })
    await renderRoute(PATH)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the provider…')
    expect(screen.getByRole('heading', { level: 1, name: 'Servers' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it.each([
    ['gone', 'NOT_FOUND', PROVIDER_GONE],
    ['unreadable', 'INTERNAL', PROVIDER_LOAD_UNAVAILABLE]
  ])('says a fixed sentence for a provider that is %s, and shows no table', async (_label, code, sentence) => {
    stubPage({ DatacenterProvider: refusedWithCode(code, 'a message of the service'), ProviderServers: serversPage([]) })
    await renderRoute(PATH)

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/Loading/u)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says it is loading the servers until the first answer', async () => {
    stubPage({ ProviderServers: { pending: true } })
    await renderRoute(PATH)

    expect(await screen.findByText('Loading the servers…')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says so when the provider has no server', async () => {
    await open({ ProviderServers: serversPage([]) })

    expect(screen.getByText('No servers yet.')).toBeInTheDocument()
  })

  it('says a fixed sentence when the servers cannot be read, and reads them again on demand', async () => {
    const stub = stubPage({ ProviderServers: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute(PATH)

    expect(await screen.findByRole('alert')).toHaveTextContent(SERVERS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the servers…')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() => {
      expect(listCalls(stub.calls)).toHaveLength(2)
    })
  })

  describeListSorting({
    operation: 'ProviderServers',
    table,
    open: (total = 25) => open({ ProviderServers: serversPage([inDatacenter(1)], total) }),
    columns: [
      ['ISO image', 'ISO_IMAGE'],
      ['Name', 'NAME'],
      ['Datacenter', 'DATACENTER_NAME'],
      ['CPUs', 'CPU_COUNT'],
      ['RAM', 'RAM_GB'],
      ['Disks', 'DISK_GB'],
      ['Purchased', 'CREATED_AT']
    ],
    first: ['Name', 'NAME'],
    second: ['Purchased', 'CREATED_AT']
  })

  describeListFiltering({
    operation: 'ProviderServers',
    open: (total = 25) => open({ ProviderServers: serversPage([inDatacenter(1)], total) }),
    typed: [
      ['Filter Name', 'web'],
      ['Filter Datacenter', 'milan'],
      ['Filter Purchased from', '2026-11-01']
    ],
    filter: { name: 'web', datacenterName: 'milan', createdAt: { from: '2026-11-01', to: null } }
  })

  itWalksThePages({
    operation: 'ProviderServers',
    open: (pages) =>
      open({
        ProviderServers: pages.map(([first, count]) =>
          serversPage(
            Array.from({ length: count }, (_, index) => inDatacenter(first + index)),
            60
          )
        )
      })
  })
})
