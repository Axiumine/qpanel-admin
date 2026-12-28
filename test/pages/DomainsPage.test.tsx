import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPlus } from '@/components/ui/icons'
import { SEARCH_UNAVAILABLE, SEARCHING } from '@/components/ui/SearchPicker'
import { DOMAINS_LOAD_UNAVAILABLE } from '@/domains/messages'

import { domainRow, domainRows, domainsPage, PICKERS, registrarIcons } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { describeListFiltering } from '../helpers/listFiltering'
import { itWalksThePages } from '../helpers/listPaging'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'
import { headerOf, pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'

const { listCalls, table, rowOf, names, waitForCalls } = listTable('Domains', 'Domains')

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

const combobox = (name: string) => screen.getByRole('combobox', { name })

/** The entries the picker of `label` is showing. */
const listed = (label: string) =>
  within(screen.getByRole('listbox', { name: `Matches for ${label}` }))
    .queryAllByRole('option')
    .map((option) => option.textContent)

/** Opens a filter and chooses the entry of this name. */
const pick = async (label: string, name: string) => {
  fireEvent.click(combobox(label))
  fireEvent.click(await screen.findByRole('option', { name }))
}

/** The first page, shown. */
const open = async (replies: Record<string, unknown> = {}) => {
  const stub = stubGraphQL({ Domains: domainsPage(domainRows(1, 2)), ...PICKERS, ...replies } as never)
  const rendered = await renderRoute('/domains')
  await screen.findByRole('table', { name: 'Domains' })

  return { stub, ...rendered }
}

describe('the domains page', () => {
  it('lists the domains, in the shell, and asks for the first page by name, with no filter', async () => {
    const stub = stubGraphQL({ Domains: domainsPage(domainRows(1, 2)), ...PICKERS } as never)
    const { container } = await renderRoute('/domains')

    await screen.findByRole('table', { name: 'Domains' })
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
    // The LAN websites' section under the list has tests of its own (`LanDomains.test.tsx`): the snapshot is the list's.
    const listAlone = container.cloneNode(true) as HTMLElement
    const websites = [...listAlone.querySelectorAll('section')].filter(
      (section) => section.querySelector('h2')?.textContent === 'LAN websites'
    )

    expect(websites).toHaveLength(1)
    websites[0]?.remove()
    expect(listAlone).toMatchSnapshot()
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
  })

  describe('a row', () => {
    it('shows the name, the registrar, the client, the day, the time left and the price', async () => {
      await open()

      expect(
        within(rowOf('domain-1.example.test'))
          .getAllByRole('cell')
          .map((cell) => cell.textContent)
      ).toEqual(['domain-1.example.test', 'Registrar 1', 'Client 1 S.r.l.', '15/03/2027', '107 days', '€15.00 annual'])
    })

    it("shows the registrar's icon before its name, asked for once, and keeps its room where there is none", async () => {
      const icon = 'data:image/png;base64,iVBORw0KGgo='
      const { stub } = await open({
        Domains: domainsPage([domainRow(1), domainRow(2, { idRegistrar: 'reg-2' }), domainRow(3, { idRegistrar: 'reg-9' })]),
        RegistrarIcons: registrarIcons([icon, null])
      })

      const cell = (number: number) => within(rowOf(`domain-${String(number)}.example.test`)).getAllByRole('cell')[1]

      await waitFor(() => {
        expect(cell(1)?.querySelector('img')).toHaveAttribute('src', icon)
      })
      expect(cell(1)?.querySelector('img')).toHaveAttribute('alt', '')

      for (const number of [1, 2, 3]) {
        const room = cell(number)?.firstElementChild?.firstElementChild

        expect(room).toHaveClass('size-8', 'shrink-0')
        expect(room?.nextSibling?.textContent).toBe(`Registrar ${String(number)}`)
      }

      expect(cell(2)?.querySelector('img')).toBeNull()
      expect(cell(3)?.querySelector('img')).toBeNull()

      const asked = stub.calls.filter((call) => call.operationName === 'RegistrarIcons')

      expect(asked).toHaveLength(1)
      expect(asked[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    })

    it('asks for the icons again each time the page is opened, so that a new icon shows', async () => {
      const { stub } = await open({ RegistrarIcons: registrarIcons([null, null]) })

      fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
      await screen.findByRole('heading', { level: 1, name: 'Settings' })
      fireEvent.click(screen.getByRole('link', { name: 'Domains' }))
      await screen.findByRole('table')

      await waitFor(() => {
        expect(stub.calls.filter((call) => call.operationName === 'RegistrarIcons')).toHaveLength(2)
      })
    })

    it('lists the domains all the same when the icons cannot be read', async () => {
      await open({ RegistrarIcons: refusedWithCode('INTERNAL', 'a message of the service') })

      expect(names()).toEqual(['domain-1.example.test', 'domain-2.example.test'])
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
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
      expect(price('domain-3.example.test')).toBe('Free')
    })

    it('shows the share of a year left as a bar before the badge', async () => {
      await open({ Domains: domainsPage([domainRow(1, { daysToExpiry: 73 })]) })

      const cell = within(rowOf('domain-1.example.test')).getAllByRole('cell')[4]

      expect(cell?.firstElementChild?.firstElementChild).toBe(within(rowOf('domain-1.example.test')).getByRole('meter'))
      expect(within(rowOf('domain-1.example.test')).getByRole('meter')).toHaveAttribute('aria-valuenow', '20')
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

      const badge = (name: string) => within(rowOf(name)).getAllByRole('cell')[4]?.firstElementChild?.lastElementChild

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
    const asked = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

    it('starts on "All", and asks for the choices of a filter only when it is opened', async () => {
      const { stub } = await open()

      expect(combobox('Client')).toHaveValue('All clients')
      expect(combobox('Registrar')).toHaveValue('All registrars')
      expect(asked(stub.calls, 'ClientOptions')).toHaveLength(0)
      expect(asked(stub.calls, 'RegistrarOptions')).toHaveLength(0)

      fireEvent.click(combobox('Client'))
      await screen.findByRole('option', { name: 'Beta S.p.A.' })
      expect(listed('Client')).toEqual(['All clients', 'Acme S.r.l.', 'Beta S.p.A.', 'Gamma S.r.l.'])
      expect(asked(stub.calls, 'ClientOptions')[0]?.variables).toEqual({ includeArchived: true })

      fireEvent.click(combobox('Registrar'))
      await screen.findByRole('option', { name: 'Registrar 1' })
      expect(listed('Registrar')).toEqual(['All registrars', 'Registrar 1', 'Registrar 2', 'Registrar 3'])
      expect(asked(stub.calls, 'RegistrarOptions')[0]?.variables).toEqual({})
    })

    it.each([
      ['Client', 'ClientOptions', 'Beta S.p.A.', { includeArchived: true, search: 'bet' }],
      ['Registrar', 'RegistrarOptions', 'Registrar 1', { search: 'bet' }]
    ])('searches the %s filter as it is typed, without "All"', async (label, operation, first, variables) => {
      const { stub } = await open()
      fireEvent.click(combobox(label))
      await screen.findByRole('option', { name: first })

      fireEvent.change(combobox(label), { target: { value: 'bet' } })

      await waitFor(() => {
        expect(asked(stub.calls, operation).at(-1)?.variables).toEqual(variables)
      })
      await waitFor(() => {
        expect(listed(label)).toHaveLength(3)
      })
      expect(listed(label)[0]).not.toMatch(/^All /)
    })

    it.each([
      ['Client', 'Beta S.p.A.', 'All clients', { idClient: 'cli-2' }],
      ['Registrar', 'Registrar 3', 'All registrars', { idRegistrar: 'reg-3' }]
    ])(
      'asks for the domains of the %s that is chosen, from the first page, and for all again',
      async (label, name, all, filter) => {
        const { stub } = await open({ Domains: domainsPage(domainRows(1, 25), 60) })
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
        await waitForCalls(stub.calls, 2)

        await pick(label, name)
        await waitForCalls(stub.calls, 3)
        expect(listCalls(stub.calls)[2]?.variables).toEqual({ ...FIRST_PAGE, ...filter })
        expect(combobox(label)).toHaveValue(name)

        fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
        await waitForCalls(stub.calls, 4)
        await pick(label, all)
        await waitForCalls(stub.calls, 5)
        expect(listCalls(stub.calls)[4]?.variables).toEqual(FIRST_PAGE)
      }
    )

    it.each([
      ['Client', 'ClientOptions', 'Beta S.p.A.'],
      ['Registrar', 'RegistrarOptions', 'Registrar 1']
    ])('asks for the choices of the %s filter again each time it is opened', async (label, operation, first) => {
      const { stub } = await open()

      for (const times of [1, 2]) {
        fireEvent.click(combobox(label))
        await waitFor(() => {
          expect(asked(stub.calls, operation)).toHaveLength(times)
        })
        await screen.findByRole('option', { name: first })
        fireEvent.keyDown(combobox(label), { key: 'Escape' })
      }
    })

    it('keeps the two filters and the search together', async () => {
      const { stub } = await open()

      await pick('Client', 'Acme S.r.l.')
      await waitForCalls(stub.calls, 2)
      await pick('Registrar', 'Registrar 2')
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

    it.each([
      ['Registrar', 'RegistrarOptions'],
      ['Client', 'ClientOptions']
    ])('drops the failure of one search of the %s filter as soon as the next is asked', async (label, operation) => {
      const replies = [refusedWithCode('INTERNAL', 'a message of the service'), { pending: true }]
      const { stub } = await open({ [operation]: replies })
      fireEvent.click(combobox(label))
      await screen.findAllByText(SEARCH_UNAVAILABLE)

      fireEvent.change(combobox(label), { target: { value: 'bet' } })

      await waitFor(() => {
        expect(stub.calls.filter((call) => call.operationName === operation)).toHaveLength(2)
      })
      expect(await screen.findByText(SEARCHING)).toBeInTheDocument()
      expect(screen.queryByText(SEARCH_UNAVAILABLE)).not.toBeInTheDocument()
    })

    it('says in the filter when its choices cannot be read, and still lists the domains', async () => {
      await open({ RegistrarOptions: refusedWithCode('INTERNAL', 'a message of the service') })

      fireEvent.click(combobox('Registrar'))

      expect(await screen.findByRole('alert')).toHaveTextContent(SEARCH_UNAVAILABLE)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByRole('table', { name: 'Domains' })).toBeInTheDocument()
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

  describeListFiltering({
    operation: 'Domains',
    open: async (total) => (await open({ Domains: domainsPage(domainRows(1, 25), total) })).stub,
    typed: [
      ['Filter Name', 'example'],
      ['Filter Registrar', 'Registrar 1'],
      ['Filter Client', 'Client'],
      ['Filter Expires from', '2026-01-01'],
      ['Filter Expires to', '2026-12-31'],
      ['Filter Time left min', '-3'],
      ['Filter Time left max', '90'],
      ['Filter Price min', '12.50']
    ],
    filter: {
      name: 'example',
      registrarName: 'Registrar 1',
      clientName: 'Client',
      expiresOn: { from: '2026-01-01', to: '2026-12-31' },
      daysToExpiry: { min: -3, max: 90 },
      priceCents: { min: 1250, max: null }
    }
  })

  describe('paging', () => {
    itWalksThePages({
      operation: 'Domains',
      open: async (pages) =>
        (await open({ Domains: pages.map(([first, count]) => domainsPage(domainRows(first, count), 60)) })).stub
    })
  })
})
