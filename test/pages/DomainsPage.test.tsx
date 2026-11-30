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

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Domains')

const table = () => screen.getByRole('table', { name: 'Domains' })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const header = (name: string) => within(table()).getByRole('columnheader', { name })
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
  sort: { field: 'NAME', direction: 'ASC' },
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
    it('is by name at first, and says which way it goes; Registrar, Client and Time left have no sort', async () => {
      await open()

      expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveTextContent(/^Name▲$/)
      for (const name of ['Expires', 'Price']) expect(header(name)).toHaveAttribute('aria-sort', 'none')
      for (const name of ['Registrar', 'Client', 'Time left']) expect(header(name)).not.toHaveAttribute('aria-sort')
    })

    it('sorts by each sortable header, flips it on a second click, and goes back to the first page', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fireEvent.click(within(header('Name')).getByRole('button'))
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ sort: { field: 'NAME', direction: 'DESC' }, offset: 0 })
      expect(header('Name')).toHaveTextContent(/^Name▼$/)

      fireEvent.click(within(header('Expires')).getByRole('button'))
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ sort: { field: 'EXPIRES_ON', direction: 'ASC' } })
      expect(header('Expires')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveAttribute('aria-sort', 'none')

      fireEvent.click(within(header('Price')).getByRole('button'))
      await waitForCalls(stub.calls, 5)
      expect(listCalls(stub.calls)[4]?.variables).toMatchObject({ sort: { field: 'PRICE_CENTS', direction: 'ASC' } })

      fireEvent.click(within(header('Price')).getByRole('button'))
      await waitForCalls(stub.calls, 6)
      expect(listCalls(stub.calls)[5]?.variables).toMatchObject({ sort: { field: 'PRICE_CENTS', direction: 'DESC' } })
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

    it('asks for the domains that expire within 30, 60 or 90 days, soonest first', async () => {
      const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      press('30 days')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual({
        ...FIRST_PAGE,
        sort: { field: 'EXPIRES_ON', direction: 'ASC' },
        expiringWithinDays: 30
      })
      expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
      expect(header('Expires')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveAttribute('aria-sort', 'none')

      press('60 days')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ expiringWithinDays: 60 })

      press('90 days')
      await waitForCalls(stub.calls, 5)
      expect(listCalls(stub.calls)[4]?.variables).toMatchObject({ expiringWithinDays: 90 })
    })

    it('asks for any number of days that is typed, and goes back to name order for "Any time"', async () => {
      const { stub } = await open()

      fill('Days', '45')
      press('Apply expiry filter')
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({
        expiringWithinDays: 45,
        sort: { field: 'EXPIRES_ON', direction: 'ASC' }
      })

      press('Any time')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toEqual(FIRST_PAGE)
      expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
    })

    it('keeps the sort the admin chose, with the filter on and off', async () => {
      const { stub } = await open()

      fireEvent.click(within(header('Price')).getByRole('button'))
      await waitForCalls(stub.calls, 2)
      press('30 days')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({
        sort: { field: 'PRICE_CENTS', direction: 'ASC' },
        expiringWithinDays: 30
      })

      press('Any time')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({
        sort: { field: 'PRICE_CENTS', direction: 'ASC' },
        expiringWithinDays: null
      })
    })

    it('flips the sort it started on, the way a header does', async () => {
      const { stub } = await open()

      press('30 days')
      await waitForCalls(stub.calls, 2)
      fireEvent.click(within(header('Expires')).getByRole('button'))
      await waitForCalls(stub.calls, 3)

      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ sort: { field: 'EXPIRES_ON', direction: 'DESC' } })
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
