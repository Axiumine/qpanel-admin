import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPlus } from '@/components/ui/icons'
import { DOMAINS_LOAD_UNAVAILABLE, OPTIONS_UNAVAILABLE } from '@/domains/messages'

import { domainRow, domainRows, domainsPage, PICKERS } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { headerOf, pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Domains')

const table = () => screen.getByRole('table', { name: 'Domains' })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const names = () =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

const waitForCalls = async (calls: readonly GraphQLCall[], count: number) => {
  await waitFor(() => {
    expect(listCalls(calls)).toHaveLength(count)
  })
}

/** What the page asks for when nothing is chosen. */
const FIRST_PAGE = {
  search: null,
  sort: [],
  limit: 25,
  offset: 0,
  idClient: null,
  idRegistrar: null,
  expiringWithinDays: null
}

/** The first page, shown, and the two pickers' answers in. */
const open = async (replies: Record<string, unknown> = {}) => {
  const stub = stubGraphQL({ Domains: domainsPage(domainRows(1, 2)), ...PICKERS, ...replies } as never)
  const rendered = await renderRoute('/domains')
  await screen.findByRole('table', { name: 'Domains' })
  await screen.findByRole('option', { name: 'Beta S.p.A.' })

  return { stub, ...rendered }
}

describe('the domains page', () => {
  it('lists the domains, in the shell, and asks for the first page by name, with no filter', async () => {
    const stub = stubGraphQL({ Domains: domainsPage(domainRows(1, 2)), ...PICKERS } as never)
    const { container } = await renderRoute('/domains')

    await screen.findByRole('table', { name: 'Domains' })
    await screen.findByRole('option', { name: 'Beta S.p.A.' })
    expect(screen.getByRole('heading', { level: 1, name: 'Domains' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Domains' })).toHaveClass('font-semibold')
    expect(names()).toEqual(['domain-1.example.test', 'domain-2.example.test'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(listCalls(stub.calls)).toHaveLength(1)
    expect(listCalls(stub.calls)[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: FIRST_PAGE
    })
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('link', { name: 'New domain' }), 'New domain', IconPlus, 'primary')
  })

  it('says it is loading until the first answer', async () => {
    stubGraphQL({ Domains: { pending: true }, ...PICKERS } as never)
    await renderRoute('/domains')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the domains…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubGraphQL({ Domains: refusedWithCode('INTERNAL', 'a message of the service'), ...PICKERS } as never)
    await renderRoute('/domains')

    expect(await screen.findByRole('alert')).toHaveTextContent(DOMAINS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the domains…')).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    stubGraphQL({ Domains: domainsPage([]), ...PICKERS } as never)
    await renderRoute('/domains')

    expect(await screen.findByText('No domains found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('links to the new domain form', async () => {
    await open()

    expect(screen.getByRole('link', { name: 'New domain' })).toHaveAttribute('href', '/domains/new')
  })

  it('asks the service again each time it is opened', async () => {
    const { stub } = await open()

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Domains' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
    expect(stub.calls.filter((call) => call.operationName === 'RegistrarOptions')).toHaveLength(2)
    expect(stub.calls.filter((call) => call.operationName === 'ClientOptions')).toHaveLength(2)
  })

  describe('a row', () => {
    it('shows the name, the registrar, the client, the day, the time left and the price', async () => {
      await open()

      expect(
        within(rowOf('domain-1.example.test'))
          .getAllByRole('cell')
          .map((cell) => cell.textContent)
      ).toEqual(['domain-1.example.test', 'Registrar 1', 'Client 1 S.r.l.', '2027-03-15', '107 days', '€15.00 annual'])
    })

    it('links to the domain and to its client', async () => {
      await open()

      const row = within(rowOf('domain-1.example.test'))

      expect(row.getByRole('link', { name: 'domain-1.example.test' })).toHaveAttribute('href', '/domains/dom-1')
      expect(row.getByRole('link', { name: 'Client 1 S.r.l.' })).toHaveAttribute('href', '/clients/cli-1')
    })

    it('shows an IDN name as a person reads it, with the A-label as its tooltip, and no tooltip for a name that has no IDN label', async () => {
      await open({
        Domains: domainsPage([domainRow(1, { name: 'xn--mller-kva.de', unicodeName: 'müller.de' }), domainRow(2)])
      })

      expect(screen.getByRole('link', { name: 'müller.de' })).toHaveAttribute('title', 'xn--mller-kva.de')
      expect(screen.getByRole('link', { name: 'domain-2.example.test' })).not.toHaveAttribute('title')
    })

    it('shows the price in euro and how often it is invoiced', async () => {
      await open({
        Domains: domainsPage([
          domainRow(1, { priceCents: 1000, invoiceFrequency: 'MONTHLY' }),
          domainRow(2, { priceCents: 123_456, invoiceFrequency: 'SEMIANNUAL' }),
          domainRow(3, { priceCents: 0, invoiceFrequency: 'ONE_OFF' })
        ])
      })

      const price = (name: string) => within(rowOf(name)).getAllByRole('cell')[5]?.textContent

      expect(price('domain-1.example.test')).toBe('€10.00 monthly')
      expect(price('domain-2.example.test')).toBe('€1,234.56 every six months')
      expect(price('domain-3.example.test')).toBe('€0.00 one-off')
    })

    it('says the time left in a badge: red once it has expired, amber from 30 days out, plain before that', async () => {
      await open({
        Domains: domainsPage([
          domainRow(1, { daysToExpiry: -5 }),
          domainRow(2, { daysToExpiry: 0 }),
          domainRow(3, { daysToExpiry: 30 }),
          domainRow(4, { daysToExpiry: 31 })
        ])
      })

      const badge = (name: string) => within(rowOf(name)).getAllByRole('cell')[4]?.firstElementChild

      expect(badge('domain-1.example.test')).toHaveTextContent('Expired 5 days ago')
      expect(badge('domain-1.example.test')).toHaveClass('bg-danger')
      expect(badge('domain-2.example.test')).toHaveTextContent('Expires today')
      expect(badge('domain-2.example.test')).toHaveClass('bg-warning')
      expect(badge('domain-3.example.test')).toHaveClass('bg-warning')
      expect(badge('domain-4.example.test')).not.toHaveClass('bg-warning')
      expect(badge('domain-4.example.test')).not.toHaveClass('bg-danger')
    })
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const { stub } = await open({
        Domains: [
          domainsPage(domainRows(1, 25), 60),
          domainsPage(domainRows(26, 25), 60),
          domainsPage([domainRow(1)]),
          domainsPage(domainRows(1, 25), 60)
        ]
      })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fill('Search domains', '  müller  ')
      press('Search domains now')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual({ ...FIRST_PAGE, search: 'müller' })

      fill('Search domains', '   ')
      press('Search domains now')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toEqual(FIRST_PAGE)
    })
  })

  describe('sorting', () => {
    const sortAsked = async (calls: readonly GraphQLCall[], count: number) => {
      await waitForCalls(calls, count)

      return listCalls(calls)[count - 1]?.variables.sort
    }

    it('offers every column, and shows no sort while the order is the default one', async () => {
      await open()

      expect(sortableColumns(table())).toEqual(['Name', 'Registrar', 'Client', 'Expires', 'Time left', 'Price'])
      expect(sortedColumns(table())).toEqual([])
    })

    it('asks the service for the field of the column that is pressed, and that one alone', async () => {
      const { stub } = await open()

      for (const [index, [words, field]] of (
        [
          ['Name', 'NAME'],
          ['Registrar', 'REGISTRAR_NAME'],
          ['Client', 'CLIENT_NAME'],
          ['Expires', 'EXPIRES_ON'],
          ['Price', 'PRICE_CENTS']
        ] as const
      ).entries()) {
        pressHeader(table(), words)

        expect(await sortAsked(stub.calls, index + 2)).toEqual([{ field, direction: 'ASC' }])
      }
      expect(sortedColumns(table())).toEqual([['Price', '▲', 'ascending']])
    })

    // The time left is counted from the expiry day: one sort, which both columns show and only the first announces.
    it('sorts the time left by the expiry day, and shows it on both columns', async () => {
      const { stub } = await open()

      pressHeader(table(), 'Time left')

      expect(await sortAsked(stub.calls, 2)).toEqual([{ field: 'EXPIRES_ON', direction: 'ASC' }])
      expect(sortedColumns(table())).toEqual([
        ['Expires', '▲', 'ascending'],
        ['Time left', '▲', null]
      ])

      pressHeader(table(), 'Expires')

      expect(await sortAsked(stub.calls, 3)).toEqual([{ field: 'EXPIRES_ON', direction: 'DESC' }])
    })

    it('never asks for a field twice when both of its columns are added to a sort', async () => {
      const { stub } = await open()
      pressHeader(table(), 'Expires')
      await sortAsked(stub.calls, 2)

      pressHeader(table(), 'Time left', true)

      expect(await sortAsked(stub.calls, 3)).toEqual([{ field: 'EXPIRES_ON', direction: 'DESC' }])
    })

    it('asks for several columns in the order they were added with Shift+click, and goes back to the first page', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await sortAsked(stub.calls, 2)

      pressHeader(table(), 'Client', true)
      await sortAsked(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0 })
      pressHeader(table(), 'Name', true)

      expect(await sortAsked(stub.calls, 4)).toEqual([
        { field: 'CLIENT_NAME', direction: 'ASC' },
        { field: 'NAME', direction: 'ASC' }
      ])
      expect(headerOf(table(), 'Client')).toHaveAttribute('aria-sort', 'ascending')
      expect(headerOf(table(), 'Name')).not.toHaveAttribute('aria-sort')
      expect(sortedColumns(table())).toEqual([
        ['Name', '▲2', null],
        ['Client', '▲1', 'ascending']
      ])
    })
  })

  describe('filtering by client and by registrar', () => {
    it('lists every client, the archived ones too, and every registrar, with "All" first', async () => {
      const { stub } = await open()

      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'All clients',
        'Acme S.r.l.',
        'Beta S.p.A.',
        'Gamma S.r.l.',
        'All registrars',
        'Registrar 1',
        'Registrar 2',
        'Registrar 3'
      ])
      expect(screen.getByRole('combobox', { name: 'Client' })).toHaveValue('')
      expect(screen.getByRole('combobox', { name: 'Registrar' })).toHaveValue('')
      expect(stub.calls.find((call) => call.operationName === 'ClientOptions')?.variables).toEqual({ includeArchived: true })
      expect(stub.calls.find((call) => call.operationName === 'RegistrarOptions')?.variables).toEqual({})
    })

    it('asks for the domains of the client that is chosen, from the first page, and for all of them again', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fireEvent.change(screen.getByRole('combobox', { name: 'Client' }), { target: { value: 'cli-2' } })
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual({ ...FIRST_PAGE, idClient: 'cli-2' })
      expect(screen.getByRole('combobox', { name: 'Client' })).toHaveValue('cli-2')

      fireEvent.change(screen.getByRole('combobox', { name: 'Client' }), { target: { value: '' } })
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toEqual(FIRST_PAGE)
    })

    it('asks for the domains of the registrar that is chosen, from the first page, and for all of them again', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fireEvent.change(screen.getByRole('combobox', { name: 'Registrar' }), { target: { value: 'reg-3' } })
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual({ ...FIRST_PAGE, idRegistrar: 'reg-3' })
      expect(screen.getByRole('combobox', { name: 'Registrar' })).toHaveValue('reg-3')

      fireEvent.change(screen.getByRole('combobox', { name: 'Registrar' }), { target: { value: '' } })
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toEqual(FIRST_PAGE)
    })

    it('keeps the two filters and the search together', async () => {
      const { stub } = await open()

      fireEvent.change(screen.getByRole('combobox', { name: 'Client' }), { target: { value: 'cli-1' } })
      await waitForCalls(stub.calls, 2)
      fireEvent.change(screen.getByRole('combobox', { name: 'Registrar' }), { target: { value: 'reg-2' } })
      await waitForCalls(stub.calls, 3)
      fill('Search domains', 'shop')
      press('Search domains now')
      await waitForCalls(stub.calls, 4)

      expect(listCalls(stub.calls)[3]?.variables).toEqual({
        ...FIRST_PAGE,
        search: 'shop',
        idClient: 'cli-1',
        idRegistrar: 'reg-2'
      })
    })

    it('says a fixed sentence when the pickers cannot be read, and still lists the domains', async () => {
      stubGraphQL({
        Domains: domainsPage(domainRows(1, 2)),
        RegistrarOptions: refusedWithCode('INTERNAL', 'a message of the service'),
        ClientOptions: PICKERS.ClientOptions
      } as never)
      await renderRoute('/domains')

      await screen.findByRole('table', { name: 'Domains' })
      expect(await screen.findByRole('alert')).toHaveTextContent(OPTIONS_UNAVAILABLE)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByRole('combobox', { name: 'Registrar' })).toBeInTheDocument()
    })

    it('says the same sentence when the clients cannot be read', async () => {
      stubGraphQL({
        Domains: domainsPage(domainRows(1, 2)),
        RegistrarOptions: PICKERS.RegistrarOptions,
        ClientOptions: refusedWithCode('INTERNAL', 'x')
      } as never)
      await renderRoute('/domains')

      expect(await screen.findByRole('alert')).toHaveTextContent(OPTIONS_UNAVAILABLE)
    })
  })

  describe('"Expiring within"', () => {
    it('is off at first', async () => {
      await open()

      expect(screen.getByRole('button', { name: 'Any time' })).toHaveAttribute('aria-pressed', 'true')
    })

    it('asks for the domains that expire within 30, 60 or 90 days, in the order of the service', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      press('30 days')
      await waitForCalls(stub.calls, 3)
      // No sort is named: soonest first is the service's own order while the filter is on.
      expect(listCalls(stub.calls)[2]?.variables).toEqual({ ...FIRST_PAGE, expiringWithinDays: 30 })
      expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
      expect(sortedColumns(table())).toEqual([])

      press('60 days')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ expiringWithinDays: 60 })

      press('90 days')
      await waitForCalls(stub.calls, 5)
      expect(listCalls(stub.calls)[4]?.variables).toMatchObject({ expiringWithinDays: 90 })
    })

    it('asks for any number of days that is typed, and for every domain again with "Any time"', async () => {
      const { stub } = await open()

      fill('Days', '45')
      press('Apply expiry filter')
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ expiringWithinDays: 45, sort: [] })

      press('Any time')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual(FIRST_PAGE)
    })

    it('keeps the sort the admin chose, with the filter on and off', async () => {
      const { stub } = await open()

      pressHeader(table(), 'Price')
      await waitForCalls(stub.calls, 2)
      press('30 days')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({
        sort: [{ field: 'PRICE_CENTS', direction: 'ASC' }],
        expiringWithinDays: 30
      })

      press('Any time')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({
        sort: [{ field: 'PRICE_CENTS', direction: 'ASC' }],
        expiringWithinDays: null
      })
    })

    it('says what is wrong with a number that is not one, and asks for nothing', async () => {
      const { stub } = await open()

      fill('Days', '4000')
      press('Apply expiry filter')

      expect(await screen.findByRole('alert')).toHaveTextContent('Enter a whole number of days, 0 to 3650.')
      expect(listCalls(stub.calls)).toHaveLength(1)
    })
  })

  describe('paging', () => {
    it('walks the pages, 25 rows each, and stops at the ends', async () => {
      const { stub } = await open({
        Domains: [domainsPage(domainRows(1, 25), 60), domainsPage(domainRows(26, 25), 60), domainsPage(domainRows(51, 10), 60)]
      })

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
