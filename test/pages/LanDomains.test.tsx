import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPlus } from '@/components/ui/icons'
import { LAN_DOMAINS_LOAD_UNAVAILABLE } from '@/domains/messages'

import { domainsPage, lanRow, lanRows, PICKERS } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { describeListFiltering } from '../helpers/listFiltering'
import { itWalksThePages } from '../helpers/listPaging'
import { describeListSorting } from '../helpers/listSorting'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'

const { listCalls, table, rowOf, names, waitForCalls } = listTable('LAN websites', 'LanDomains')

/** The page with the public list still on its way, so that the only table and pager are the LAN websites'. */
const visit = async (replies: Record<string, unknown> = {}) => {
  const stub = stubGraphQL({ Domains: { pending: true }, ...PICKERS, ...replies } as never)
  const rendered = await renderRoute('/domains')
  await screen.findByRole('heading', { level: 2, name: 'LAN websites' })

  return { stub, ...rendered }
}

const open = async (replies: Record<string, unknown> = {}) => {
  const visited = await visit({ LanDomains: domainsPage(lanRows(1, 2)), ...replies })
  await screen.findByRole('table', { name: 'LAN websites' })

  return visited
}

const section = () => screen.getByRole('region', { name: 'LAN websites' })

describe('the LAN websites of the domains page', () => {
  it('lists them in a section of their own, asked for apart, a page at a time', async () => {
    const { stub } = await open()

    expect(names()).toEqual(['site-1.example.lan', 'site-2.example.lan'])
    expect(listCalls(stub.calls)).toHaveLength(1)
    expect(listCalls(stub.calls)[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1'
    })
    expect(listCalls(stub.calls)[0]?.variables).toEqual({ sort: [], limit: 25, offset: 0 })
    expect(section()).toHaveClass('flex', 'flex-col', 'gap-4')
    expect(screen.getByRole('heading', { level: 2, name: 'LAN websites' })).toHaveClass('text-lg', 'font-semibold')
    expect(screen.getByRole('heading', { level: 2, name: 'LAN websites' }).parentElement).toHaveClass(
      'flex',
      'items-center',
      'justify-between',
      'gap-4'
    )
    expect(within(section()).getByText('1–2 of 2')).toBeInTheDocument()
  })

  it('has its own way to add one', async () => {
    await open()

    const add = within(section()).getByRole('link', { name: 'New LAN website' })

    expect(add).toHaveAttribute('href', '/domains/lan/new')
    expectIconButton(add, 'New LAN website', IconPlus, 'primary')
  })

  it('shows the name and the client, each a link, and a dash for a website of no client', async () => {
    await open({
      LanDomains: domainsPage([
        lanRow(1, { name: 'xn--mller-kva.lan', unicodeName: 'müller.lan', idClient: 'cli-1', clientName: 'Acme S.r.l.' }),
        lanRow(2)
      ])
    })

    const cells = (name: string) => within(rowOf(name)).getAllByRole('cell')
    const link = within(rowOf('müller.lan')).getByRole('link', { name: 'müller.lan' })

    expect(cells('müller.lan').map((cell) => cell.textContent)).toEqual(['müller.lan', 'Acme S.r.l.'])
    expect(link).toHaveAttribute('href', '/domains/lan-1')
    expect(link).toHaveAttribute('title', 'xn--mller-kva.lan')
    expect(link).toHaveClass('text-brand', 'underline')
    expect(within(table()).getByRole('link', { name: 'Acme S.r.l.' })).toHaveAttribute('href', '/clients/cli-1')
    expect(within(table()).getByRole('link', { name: 'Acme S.r.l.' })).toHaveClass('text-brand', 'underline')
    expect(cells('site-2.example.lan').map((cell) => cell.textContent)).toEqual(['site-2.example.lan', '—'])
    expect(within(rowOf('site-2.example.lan')).getAllByRole('link')).toHaveLength(1)
  })

  it('draws no table with no website at all, only a line that says so', async () => {
    await visit({ LanDomains: domainsPage([]) })

    expect(await within(section()).findByText('No LAN websites yet.')).toHaveClass('text-sm', 'text-ink-muted')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('No LAN websites found.')).not.toBeInTheDocument()
  })

  it('keeps the table when a filter hides every website, and once the filter is emptied', async () => {
    const { stub } = await open({
      LanDomains: [domainsPage(lanRows(1, 2)), domainsPage([]), domainsPage([])]
    })

    fill('Filter Name', 'nothing')
    expect(await screen.findByText('No LAN websites found.')).toBeInTheDocument()

    fill('Filter Name', '')
    await waitForCalls(stub.calls, 3)

    expect(screen.getByRole('table', { name: 'LAN websites' })).toBeInTheDocument()
    expect(screen.queryByText('No LAN websites yet.')).not.toBeInTheDocument()
  })

  it('says it is loading, and nothing of there being none, until the first answer', async () => {
    await visit({ LanDomains: { pending: true } })

    expect(await within(section()).findByText('Loading the LAN websites…')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('No LAN websites yet.')).not.toBeInTheDocument()
  })

  it('says a fixed sentence when they cannot be read, and reads them again on demand', async () => {
    await visit({
      LanDomains: [refusedWithCode('INTERNAL', 'a message of the service'), domainsPage(lanRows(1, 2))]
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(LAN_DOMAINS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the LAN websites…')).not.toBeInTheDocument()

    press('Try again')

    expect(await screen.findByRole('table', { name: 'LAN websites' })).toBeInTheDocument()
    expect(names()).toEqual(['site-1.example.lan', 'site-2.example.lan'])
  })

  it('asks the service again each time the page is opened', async () => {
    const { stub } = await open()

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Domains' }))
    await screen.findByRole('table', { name: 'LAN websites' })

    await waitForCalls(stub.calls, 2)
  })

  describeListSorting({
    operation: 'LanDomains',
    table,
    open: async (total) => (await open({ LanDomains: domainsPage(lanRows(1, 25), total) })).stub,
    columns: [
      ['Name', 'NAME'],
      ['Client', 'CLIENT_NAME']
    ],
    first: ['Name', 'NAME'],
    second: ['Client', 'CLIENT_NAME']
  })

  describeListFiltering({
    operation: 'LanDomains',
    open: async (total) => (await open({ LanDomains: domainsPage(lanRows(1, 25), total) })).stub,
    typed: [
      ['Filter Name', 'intra'],
      ['Filter Client', 'Acme']
    ],
    filter: { name: 'intra', clientName: 'Acme' }
  })

  describe('paging', () => {
    itWalksThePages({
      operation: 'LanDomains',
      open: async (pages) =>
        (await open({ LanDomains: pages.map(([first, count]) => domainsPage(lanRows(first, count), 60)) })).stub
    })
  })
})
