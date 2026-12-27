import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconServer, IconTrash } from '@/components/ui/icons'
import {
  DATACENTER_DELETE_UNAVAILABLE,
  DATACENTER_GONE,
  DATACENTER_IN_USE,
  DATACENTERS_LOAD_UNAVAILABLE
} from '@/datacenters/messages'

import { columnsOf } from '../helpers/credentials'
import {
  datacenter,
  datacenterDetail,
  datacenterMap,
  datacenterProviderDetail,
  datacenterRows,
  datacentersPage,
  providerLogosPage
} from '../helpers/datacenters'
import { cancelDeletion } from '../helpers/dialogs'
import { fill, press } from '../helpers/forms'
import { type GraphQLReplies, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { describeListFiltering } from '../helpers/listFiltering'
import { itWalksThePages } from '../helpers/listPaging'
import { describeListSorting } from '../helpers/listSorting'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'
import { findToast, shownToasts } from '../helpers/toasts'

const { listCalls, table, rowOf, names } = listTable('Datacenters', 'Datacenters')

/** The page asks for the map beside the list: an empty one, unless a test says otherwise. */
const stubPage = (replies: GraphQLReplies) => stubGraphQL({ DatacenterMap: datacenterMap(), ...replies })

/** The operations of the list and of what is done to its rows, the map's own left out. */
const operations = (calls: readonly { operationName: string }[]) =>
  calls.map((call) => call.operationName).filter((name) => name !== 'DatacenterMap')

describe('the datacenters page', () => {
  it('lists the datacenters, in the shell, and asks for the first page by name', async () => {
    const stub = stubPage({
      Datacenters: datacentersPage([datacenter(1), datacenter(2, { providerName: null, region: null })], 2)
    })
    await renderRoute('/datacenters')

    await screen.findByRole('table', { name: 'Datacenters' })
    expect(screen.getByRole('heading', { level: 1, name: 'Datacenters' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
    expect(names()).toEqual(['Datacenter 1', 'Datacenter 2'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenters…')).not.toBeInTheDocument()
    expect(screen.queryByText('No datacenters found.')).not.toBeInTheDocument()
    expect(operations(stub.calls)).toEqual(['Datacenters'])
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Datacenters',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { search: null, sort: [], limit: 25, offset: 0 }
    })
  })

  it('shows the provider, the region and the created day, and a dash where there is none', async () => {
    stubPage({
      Datacenters: datacentersPage([
        datacenter(1, { geoRegion: { name: 'Falkenstein, Germany', latitude: 50.4779, longitude: 12.3713 } }),
        datacenter(2, { providerName: null, region: null })
      ])
    })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    expect(columnsOf(table())).toEqual(['Name', 'Provider', 'Region', 'GEO Region', 'Created', 'Actions'])
    const [first, second] = [rowOf('Datacenter 1'), rowOf('Datacenter 2')] as [HTMLElement, HTMLElement]
    expect(
      within(first)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['Datacenter 1', 'Provider 1', 'region-1', 'Falkenstein, Germany', '28/11/2026', ''])
    expect(
      within(second)
        .getAllByRole('cell')
        .slice(1, 4)
        .map((cell) => cell.textContent)
    ).toEqual(['—', '—', '—'])
  })

  it('shows the flag of the country before the name of the GEO Region', async () => {
    stubPage({
      Datacenters: datacentersPage([
        datacenter(1, { geoRegion: { name: 'Roma, Italia', latitude: 41.9028, longitude: 12.4964 } })
      ])
    })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    // The first load of the borders of the world takes a moment.
    const flag = await within(rowOf('Datacenter 1')).findByRole('img', { name: 'Flag of Italy' }, { timeout: 10_000 })

    expect(flag.parentElement).toHaveClass('flow-root')
    expect(flag.parentElement?.firstElementChild).toBe(flag)
    expect(flag.parentElement).toHaveTextContent('Roma, Italia')
  })

  it('shows the logo of a provider beside its name', async () => {
    stubPage({
      Datacenters: datacentersPage([datacenter(1)]),
      DatacenterProviderLogos: providerLogosPage([{ id: 'prov-1', logoDataUrl: 'data:image/png;base64,AQID' }])
    })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    await waitFor(() => {
      expect(
        within(rowOf('Datacenter 1') as HTMLElement)
          .getByText('Provider 1')
          .querySelector('img')
      ).toHaveAttribute('src', 'data:image/png;base64,AQID')
    })
  })

  it('opens the servers of all the datacenters of a provider from its name', async () => {
    stubPage({
      Datacenters: datacentersPage([datacenter(7)]),
      DatacenterProvider: datacenterProviderDetail(7),
      ProviderServers: serversPage([])
    })
    const { router } = await renderRoute('/datacenters')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: 'Provider 7' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Servers of Provider 7' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/datacenter-providers/prov-7/servers')
  })

  it('asks for the logos again each time the page is opened, so that a new logo shows', async () => {
    const stub = stubPage({
      Datacenters: datacentersPage([datacenter(1)]),
      DatacenterProviderLogos: providerLogosPage([])
    })
    const { router } = await renderRoute('/datacenters')
    await screen.findByRole('table', { name: 'Datacenters' })

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    await router.navigate({ to: '/datacenters' })
    await screen.findByRole('table', { name: 'Datacenters' })

    await waitFor(() => {
      expect(stub.calls.filter((call) => call.operationName === 'DatacenterProviderLogos')).toHaveLength(2)
    })
  })

  it('says it is loading until the first answer', async () => {
    stubPage({ Datacenters: { pending: true } })
    await renderRoute('/datacenters')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenters…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    stubPage({ Datacenters: datacentersPage([]) })
    await renderRoute('/datacenters')

    expect(await screen.findByText('No datacenters found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubPage({ Datacenters: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/datacenters')

    expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTERS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenters…')).not.toBeInTheDocument()
  })

  it('links to the new datacenter form, and from a row to the page of the datacenter and to its edit form', async () => {
    stubPage({ Datacenters: datacentersPage([datacenter(7)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    expect(screen.getByRole('link', { name: 'New datacenter' })).toHaveAttribute('href', '/datacenters/new')
    expectIconButton(screen.getByRole('link', { name: 'New datacenter' }), 'New datacenter', IconPlus, 'primary')
    expect(screen.getByRole('link', { name: 'Edit datacenter Datacenter 7' })).toHaveAttribute('href', '/datacenters/dc-7/edit')
    expect(screen.getByRole('link', { name: 'Datacenter 7' })).toHaveAttribute('href', '/datacenters/dc-7')
    expect(screen.getByRole('link', { name: 'Servers of datacenter Datacenter 7' })).toHaveAttribute('href', '/datacenters/dc-7')
  })

  it.each([
    ['the name', 'Datacenter 7'],
    ['the servers button', 'Servers of datacenter Datacenter 7']
  ])('opens the page of a datacenter and its servers from %s of its row', async (_label, link) => {
    stubPage({ Datacenters: datacentersPage([datacenter(7)]), Datacenter: datacenterDetail(7), Servers: serversPage([]) })
    const { router } = await renderRoute('/datacenters')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: link }))

    expect(await screen.findByRole('region', { name: 'Servers' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/datacenters/dc-7')
  })

  it('offers the actions of a row as icons: a link to its servers, one to edit it and a button to delete it', async () => {
    stubPage({ Datacenters: datacentersPage([datacenter(7)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    expectIconButton(
      screen.getByRole('link', { name: 'Servers of datacenter Datacenter 7' }),
      'Add or manage servers',
      IconServer
    )
    expectIconButton(screen.getByRole('link', { name: 'Edit datacenter Datacenter 7' }), 'Edit datacenter', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete datacenter Datacenter 7' }), 'Delete datacenter', IconTrash)
  })

  it('asks the service again each time it is opened', async () => {
    const stub = stubPage({ Datacenters: datacentersPage([datacenter(1)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
    expect(stub.calls.filter((call) => call.operationName === 'DatacenterMap')).toHaveLength(2)
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const stub = stubPage({
        Datacenters: [
          datacentersPage(datacenterRows(1, 25), 60),
          datacentersPage(datacenterRows(26, 25), 60),
          datacentersPage(datacenterRows(1, 1)),
          datacentersPage(datacenterRows(1, 25), 60)
        ]
      })
      await renderRoute('/datacenters')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()

      fill('Search datacenters', '  hetzner  ')
      press('Search datacenters now')
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })
      expect(listCalls(stub.calls)[2]?.variables).toEqual({
        search: 'hetzner',
        sort: [],
        limit: 25,
        offset: 0
      })

      fill('Search datacenters', '   ')
      press('Search datacenters now')
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(4)
      })
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ search: null, offset: 0 })
    })
  })

  describeListSorting({
    operation: 'Datacenters',
    table,
    open: async (total) => {
      const stub = stubPage({ Datacenters: datacentersPage(datacenterRows(1, 25), total) })
      await renderRoute('/datacenters')
      await screen.findByRole('table')

      return stub
    },
    columns: [
      ['Name', 'NAME'],
      ['Provider', 'PROVIDER'],
      ['Region', 'REGION'],
      ['GEO Region', 'GEO_REGION'],
      ['Created', 'CREATED_AT']
    ],
    first: ['Name', 'NAME'],
    second: ['Region', 'REGION']
  })

  describeListFiltering({
    operation: 'Datacenters',
    open: async (total) => {
      const stub = stubPage({ Datacenters: datacentersPage(datacenterRows(1, 25), total) })
      await renderRoute('/datacenters')
      await screen.findByRole('table')

      return stub
    },
    typed: [
      ['Filter Name', 'dc'],
      ['Filter Provider', 'acme'],
      ['Filter Region', 'eu'],
      ['Filter GEO Region', 'Lombardy'],
      ['Filter Created from', '2026-01-01']
    ],
    filter: {
      name: 'dc',
      providerName: 'acme',
      region: 'eu',
      geoRegion: 'Lombardy',
      createdAt: { from: '2026-01-01', to: null }
    }
  })

  describe('paging', () => {
    itWalksThePages({
      operation: 'Datacenters',
      open: async (pages) => {
        const stub = stubGraphQL({
          Datacenters: pages.map(([first, count]) => datacentersPage(datacenterRows(first, count), 60))
        })
        await renderRoute('/datacenters')
        await screen.findByRole('table')

        return stub
      }
    })
  })

  describe('deleting', () => {
    const open = async (replies: GraphQLReplies) => {
      const stub = stubPage({ Datacenters: datacentersPage([datacenter(1), datacenter(2)]), ...replies })
      await renderRoute('/datacenters')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Delete datacenter Datacenter 1' }))

      return stub
    }

    it('asks first, names the datacenter, and sends nothing when the admin cancels', async () => {
      const stub = await open({})

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this datacenter?' })
      expect(dialog).toHaveTextContent('Datacenter 1 will be deleted. This cannot be undone.')
      await cancelDeletion(dialog, 'Delete datacenter')
      expect(operations(stub.calls)).toEqual(['Datacenters'])
    })

    it('deletes on confirmation, says so, and shows the list as it is now', async () => {
      const stub = await open({
        DeleteDatacenter: { data: { deleteDatacenter: true } },
        Datacenters: [datacentersPage([datacenter(1), datacenter(2)]), datacentersPage([datacenter(2)])]
      })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

      await findToast('Deleted Datacenter 1.')
      await waitFor(() => {
        expect(names()).toEqual(['Datacenter 2'])
      })
      expect(operations(stub.calls)).toEqual(['Datacenters', 'DeleteDatacenter', 'Datacenters'])
      expect(stub.calls.find((call) => call.operationName === 'DeleteDatacenter')).toMatchObject({
        variables: { id: 'dc-1' },
        authorization: 'Bearer access:tok-1'
      })
    })

    it('goes on saying so on the page the admin goes to next', async () => {
      await open({ DeleteDatacenter: { data: { deleteDatacenter: true } } })
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))
      await findToast('Deleted Datacenter 1.')

      fireEvent.click(screen.getByRole('link', { name: 'Settings' }))

      expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
      expect(shownToasts()).toStrictEqual([['Deleted Datacenter 1.', 'notice']])
    })

    it('says a datacenter that still hosts instance nodes cannot be deleted, and leaves the list alone', async () => {
      const stub = await open({ DeleteDatacenter: refusedWithCode('CONFLICT', 'a message of the service') })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTER_IN_USE)
      expect(screen.getByRole('alert')).toHaveTextContent(
        'This datacenter still hosts instance nodes or servers. Move or delete them first.'
      )
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(listCalls(stub.calls)).toHaveLength(1)
    })

    it.each([
      ['a datacenter that is already gone', refusedWithCode('NOT_FOUND', 'x'), DATACENTER_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), DATACENTER_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, DATACENTER_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteDatacenter: false } }, DATACENTER_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s', async (_label, reply, sentence) => {
      await open({ DeleteDatacenter: reply })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(shownToasts()).toStrictEqual([[sentence, 'error']])
    })

    it('replaces an earlier failure with the success that follows it', async () => {
      await open({ DeleteDatacenter: [refusedWithCode('CONFLICT', 'x'), { data: { deleteDatacenter: true } }] })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))
      await screen.findByRole('alert')
      fireEvent.click(screen.getByRole('button', { name: 'Delete datacenter Datacenter 1' }))
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

      await findToast('Deleted Datacenter 1.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
