import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { CLIENTS_LOAD_UNAVAILABLE } from '@/clients/messages'
import { IconPlus } from '@/components/ui/icons'

import { clientRow, clientRows, clientsPage } from '../helpers/clients'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff } from '../helpers/icons'
import { renderRoute } from '../helpers/render'

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Clients')

const table = () => screen.getByRole('table', { name: 'Clients' })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const legalNames = () =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

const waitForCalls = async (calls: readonly GraphQLCall[], count: number) => {
  await waitFor(() => {
    expect(listCalls(calls)).toHaveLength(count)
  })
}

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
        sort: { field: 'LEGAL_NAME', direction: 'ASC' },
        limit: 25,
        offset: 0,
        includeArchived: false
      }
    })
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('link', { name: 'New client' }), 'New client', IconPlus, 'primary')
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
      '2026-11-28'
    ])
    expect(cells('Client 2 S.r.l.').map((cell) => cell.textContent)).toEqual([
      'Client 2 S.r.l.',
      '—',
      '—',
      '—',
      'Active',
      '2026-11-28'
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
        sort: { field: 'LEGAL_NAME', direction: 'ASC' },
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

  describe('sorting', () => {
    it('sorts by each sortable header, flips it on a second click, and says which way it goes', async () => {
      const stub = stubGraphQL({ Clients: clientsPage(clientRows(1, 2)) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      const header = (name: string) => within(table()).getByRole('columnheader', { name })
      expect(header('Legal name')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Legal name')).toHaveTextContent(/^Legal name▲$/)
      for (const name of ['Trading name', 'City', 'Created']) expect(header(name)).toHaveAttribute('aria-sort', 'none')
      for (const name of ['Email', 'Status']) expect(header(name)).not.toHaveAttribute('aria-sort')

      fireEvent.click(within(header('Legal name')).getByRole('button'))
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ sort: { field: 'LEGAL_NAME', direction: 'DESC' } })
      expect(header('Legal name')).toHaveTextContent(/^Legal name▼$/)

      for (const [index, [name, field]] of [
        ['Trading name', 'TRADING_NAME'],
        ['City', 'CITY'],
        ['Created', 'CREATED_AT']
      ].entries()) {
        fireEvent.click(within(header(name as string)).getByRole('button'))
        await waitForCalls(stub.calls, index + 3)
        expect(listCalls(stub.calls)[index + 2]?.variables).toMatchObject({ sort: { field, direction: 'ASC' } })
        expect(header(name as string)).toHaveAttribute('aria-sort', 'ascending')
      }
      expect(header('Legal name')).toHaveAttribute('aria-sort', 'none')
    })

    it('goes back to the first page when the sort changes', async () => {
      const stub = stubGraphQL({ Clients: clientsPage(clientRows(1, 25), 60) })
      await renderRoute('/clients')
      await screen.findByRole('table')

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)
      fireEvent.click(within(table()).getByRole('button', { name: /City/ }))
      await waitForCalls(stub.calls, 3)

      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0 })
    })
  })

  describe('paging', () => {
    it('walks the pages, 25 rows each, and stops at the ends', async () => {
      const stub = stubGraphQL({
        Clients: [clientsPage(clientRows(1, 25), 60), clientsPage(clientRows(26, 25), 60), clientsPage(clientRows(51, 10), 60)]
      })
      await renderRoute('/clients')
      await screen.findByRole('table')

      expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Previous page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ offset: 25, limit: 25 })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('51–60 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 50 })
      expectOff(screen.getByRole('button', { name: 'Next page' }))
    })
  })
})
