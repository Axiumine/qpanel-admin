import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { CLIENTS_LOAD_UNAVAILABLE } from '@/clients/messages'
import { IconPlus } from '@/components/ui/icons'

import { clientRow, clientRows, clientsPage } from '../helpers/clients'
import { fill, press, tick } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { describeListFiltering } from '../helpers/listFiltering'
import { itWalksThePages } from '../helpers/listPaging'
import { describeListSorting } from '../helpers/listSorting'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'

const { listCalls, table, rowOf, names: legalNames, waitForCalls } = listTable('Clients', 'Clients')

describe('the clients page', () => {
  it('lists the clients, in the shell, and asks for the first page by legal name, archived ones left out', async () => {
    const stub = stubGraphQL({
      Clients: clientsPage([clientRow(1), clientRow(2, { tradingName: null, city: null, email: null })], 2)
    })
    const { container } = await renderRoute('/clients')

    await screen.findByRole('table', { name: 'Clients' })
    expect(screen.getByRole('heading', { level: 1, name: 'Clients' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(legalNames()).toEqual(['Client 1 S.r.l.', 'Client 2 S.r.l.'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Clients',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: {
        search: null,
        sort: [],
        limit: 25,
        offset: 0,
        includeArchived: false
      }
    })
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('link', { name: 'New client' }), 'New client', IconPlus, 'primary')
  })

  it('cuts a long email address, whole in its tooltip', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
    await renderRoute('/clients')

    const email = await screen.findByText('client-1@example.test')
    expect(email).toHaveClass('truncate', 'max-w-36')
    expect(email).toHaveAttribute('title', 'client-1@example.test')
  })

  it('says it is loading until the first answer', async () => {
    stubGraphQL({ Clients: { pending: true } })
    await renderRoute('/clients')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the clients…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows what each row has, a link to the client, and a dash where it has nothing', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1), clientRow(2, { tradingName: null, city: null, email: null })]) })
    await renderRoute('/clients')
    await screen.findByRole('table')

    const cells = (name: string) => within(rowOf(name)).getAllByRole('cell')
    expect(cells('Client 1 S.r.l.').map((cell) => cell.textContent)).toEqual([
      'Client 1 S.r.l.',
      'Trading 1',
      'City 1',
      'client-1@example.test',
      'Active',
      '28/11/2026'
    ])
    expect(cells('Client 2 S.r.l.').map((cell) => cell.textContent)).toEqual([
      'Client 2 S.r.l.',
      '—',
      '—',
      '—',
      'Active',
      '28/11/2026'
    ])
    expect(screen.getByRole('link', { name: 'Client 1 S.r.l.' })).toHaveAttribute('href', '/clients/cli-1')
  })

  it('says which clients are archived', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1), clientRow(2, { archivedAt: '2026-11-29T10:00:00.000Z' })]) })
    await renderRoute('/clients')
    await screen.findByRole('table')

    expect(within(rowOf('Client 1 S.r.l.')).getAllByRole('cell')[4]).toHaveTextContent(/^Active$/)
    expect(within(rowOf('Client 2 S.r.l.')).getAllByRole('cell')[4]).toHaveTextContent(/^Archived$/)
  })

  it('says so when nothing matches', async () => {
    stubGraphQL({ Clients: clientsPage([]) })
    await renderRoute('/clients')

    expect(await screen.findByText('No clients found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubGraphQL({ Clients: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/clients')

    expect(await screen.findByRole('alert')).toHaveTextContent(CLIENTS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the clients…')).not.toBeInTheDocument()
  })

  it('links to the new client form', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
    await renderRoute('/clients')
    await screen.findByRole('table')

    expect(screen.getByRole('link', { name: 'New client' })).toHaveAttribute('href', '/clients/new')
  })

  it('asks the service again each time it is opened', async () => {
    const stub = stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
    await renderRoute('/clients')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Clients' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
  })

  it('is one click away from the sidebar, and opens a client from its name', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1)]), Client: { pending: true } })
    const { router } = await renderRoute('/')

    fireEvent.click(screen.getByRole('link', { name: 'Clients' }))
    fireEvent.click(await screen.findByRole('link', { name: 'Client 1 S.r.l.' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/clients/cli-1')
    })
  })

  describe('showing archived clients', () => {
    it('is off at first, and asks for them when it is turned on, from the first page', async () => {
      const stub = stubGraphQL({
        Clients: [clientsPage(clientRows(1, 25), 60), clientsPage(clientRows(26, 25), 60), clientsPage([clientRow(1)])]
      })
      await renderRoute('/clients')
      await screen.findByRole('table')
      expect(screen.getByLabelText('Show archived')).not.toBeChecked()

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)
      tick('Show archived')
      await waitForCalls(stub.calls, 3)

      expect(screen.getByLabelText('Show archived')).toBeChecked()
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ includeArchived: true, offset: 0 })
    })

    it('can be turned off again', async () => {
      const stub = stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      tick('Show archived')
      await waitForCalls(stub.calls, 2)
      tick('Show archived')
      await waitForCalls(stub.calls, 3)

      expect(listCalls(stub.calls).map((call) => call.variables.includeArchived)).toEqual([false, true, false])
    })
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const stub = stubGraphQL({
        Clients: [
          clientsPage(clientRows(1, 25), 60),
          clientsPage(clientRows(26, 25), 60),
          clientsPage([clientRow(1)]),
          clientsPage(clientRows(1, 25), 60)
        ]
      })
      await renderRoute('/clients')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fill('Search clients', '  acme  ')
      press('Search clients now')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual({
        search: 'acme',
        sort: [],
        limit: 25,
        offset: 0,
        includeArchived: false
      })

      fill('Search clients', '   ')
      press('Search clients now')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ search: null, offset: 0 })
    })

    it('keeps the term when archived clients are shown', async () => {
      const stub = stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      fill('Search clients', 'acme')
      press('Search clients now')
      await waitForCalls(stub.calls, 2)
      tick('Show archived')
      await waitForCalls(stub.calls, 3)

      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ search: 'acme', includeArchived: true })
    })
  })

  it('offers the two statuses to filter by', async () => {
    stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
    await renderRoute('/clients')
    await screen.findByRole('table', { name: 'Clients' })

    const options = within(screen.getByLabelText('Filter Status')).getAllByRole('option')
    expect(options.map((option) => option.getAttribute('label'))).toEqual(['All', 'Active', 'Archived'])
  })

  describeListSorting({
    operation: 'Clients',
    table,
    open: async (total) => {
      const stub = stubGraphQL({ Clients: clientsPage(clientRows(1, 25), total) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      return stub
    },
    columns: [
      ['Legal name', 'LEGAL_NAME'],
      ['Trading name', 'TRADING_NAME'],
      ['City', 'CITY'],
      ['Email', 'EMAIL'],
      ['Status', 'STATUS'],
      ['Created', 'CREATED_AT']
    ],
    first: ['Legal name', 'LEGAL_NAME'],
    second: ['Status', 'STATUS']
  })

  it.each([
    ['the archived ones, which it asks for whatever the toggle says', 'archived', true],
    ['the active ones, with the toggle left as it is', 'active', false]
  ])('filters by status %s', async (_label, status, archived) => {
    const stub = stubGraphQL({ Clients: clientsPage([clientRow(1)]) })
    await renderRoute('/clients')
    await screen.findByRole('table', { name: 'Clients' })

    fill('Filter Status', status)

    await waitForCalls(stub.calls, 2)
    expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ filter: { archived }, includeArchived: archived })
  })

  describeListFiltering({
    operation: 'Clients',
    open: async (total) => {
      const stub = stubGraphQL({ Clients: clientsPage(clientRows(1, 25), total) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      return stub
    },
    typed: [
      ['Filter Legal name', ' acme '],
      ['Filter Trading name', 'ac'],
      ['Filter City', 'Rome'],
      ['Filter Email', '@example.com'],
      ['Filter Status', 'archived'],
      ['Filter Created from', '2026-01-01'],
      ['Filter Created to', '2026-12-31']
    ],
    filter: {
      legalName: 'acme',
      tradingName: 'ac',
      city: 'Rome',
      email: '@example.com',
      archived: true,
      createdAt: { from: '2026-01-01', to: '2026-12-31' }
    }
  })

  describe('paging', () => {
    itWalksThePages({
      operation: 'Clients',
      open: async (pages) => {
        const stub = stubGraphQL({ Clients: pages.map(([first, count]) => clientsPage(clientRows(first, count), 60)) })
        await renderRoute('/clients')
        await screen.findByRole('table')

        return stub
      }
    })
  })
})
