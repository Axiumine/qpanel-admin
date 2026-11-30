import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  DATACENTER_DELETE_UNAVAILABLE,
  DATACENTER_GONE,
  DATACENTER_HAS_NODES,
  DATACENTERS_LOAD_UNAVAILABLE
} from '@/datacenters/messages'

import { datacenter, datacenterRows, datacentersPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectIconButton, expectOff } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { findToast, shownToasts } from '../helpers/toasts'

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Datacenters')

const table = () => screen.getByRole('table', { name: 'Datacenters' })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const names = () =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

describe('the datacenters page', () => {
  it('lists the datacenters, in the shell, and asks for the first page by name', async () => {
    const stub = stubGraphQL({
      Datacenters: datacentersPage([datacenter(1), datacenter(2, { provider: null, region: null })], 2)
    })
    await renderRoute('/datacenters')

    await screen.findByRole('table', { name: 'Datacenters' })
    expect(screen.getByRole('heading', { level: 1, name: 'Datacenters' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
    expect(names()).toEqual(['Datacenter 1', 'Datacenter 2'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenters…')).not.toBeInTheDocument()
    expect(screen.queryByText('No datacenters found.')).not.toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Datacenters',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { search: null, sort: { field: 'NAME', direction: 'ASC' }, limit: 25, offset: 0 }
    })
  })

  it('shows the provider, the region and the created day, and a dash where there is none', async () => {
    stubGraphQL({ Datacenters: datacentersPage([datacenter(1), datacenter(2, { provider: null, region: null })]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    const [first, second] = [rowOf('Datacenter 1'), rowOf('Datacenter 2')] as [HTMLElement, HTMLElement]
    expect(
      within(first)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['Datacenter 1', 'Provider 1', 'region-1', '2026-11-28', ''])
    expect(
      within(second)
        .getAllByRole('cell')
        .slice(1, 3)
        .map((cell) => cell.textContent)
    ).toEqual(['—', '—'])
  })

  it('says it is loading until the first answer', async () => {
    stubGraphQL({ Datacenters: { pending: true } })
    await renderRoute('/datacenters')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenters…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    stubGraphQL({ Datacenters: datacentersPage([]) })
    await renderRoute('/datacenters')

    expect(await screen.findByText('No datacenters found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubGraphQL({ Datacenters: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/datacenters')

    expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTERS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenters…')).not.toBeInTheDocument()
  })

  it('links to the new datacenter form and to the edit form of a row', async () => {
    stubGraphQL({ Datacenters: datacentersPage([datacenter(7)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    expect(screen.getByRole('link', { name: 'New datacenter' })).toHaveAttribute('href', '/datacenters/new')
    expectIconButton(screen.getByRole('link', { name: 'New datacenter' }), 'New datacenter', IconPlus, 'primary')
    expect(screen.getByRole('link', { name: 'Edit datacenter Datacenter 7' })).toHaveAttribute('href', '/datacenters/dc-7/edit')
  })

  it('offers the actions of a row as icons: a link to edit it and a button to delete it', async () => {
    stubGraphQL({ Datacenters: datacentersPage([datacenter(7)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    expectIconButton(screen.getByRole('link', { name: 'Edit datacenter Datacenter 7' }), 'Edit datacenter', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete datacenter Datacenter 7' }), 'Delete datacenter', IconTrash)
  })

  it('asks the service again each time it is opened', async () => {
    const stub = stubGraphQL({ Datacenters: datacentersPage([datacenter(1)]) })
    await renderRoute('/datacenters')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const stub = stubGraphQL({
        Datacenters: [
          datacentersPage(datacenterRows(1, 25), 60),
          datacentersPage(datacenterRows(1, 1)),
          datacentersPage(datacenterRows(1, 25), 60)
        ]
      })
      await renderRoute('/datacenters')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(2)
      })

      fill('Search datacenters', '  hetzner  ')
      press('Search datacenters now')
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })
      expect(listCalls(stub.calls)[2]?.variables).toEqual({
        search: 'hetzner',
        sort: { field: 'NAME', direction: 'ASC' },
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

  describe('sorting', () => {
    it('sorts by a header, flips it on the second click, and says which way it goes', async () => {
      const stub = stubGraphQL({ Datacenters: datacentersPage(datacenterRows(1, 2)) })
      await renderRoute('/datacenters')
      await screen.findByRole('table')

      const header = (name: string) => within(table()).getByRole('columnheader', { name })
      expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Created')).toHaveAttribute('aria-sort', 'none')
      expect(header('Provider')).not.toHaveAttribute('aria-sort')
      expect(header('Region')).not.toHaveAttribute('aria-sort')
      expect(header('Actions')).not.toHaveAttribute('aria-sort')

      fireEvent.click(within(header('Name')).getByRole('button'))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(2)
      })
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ sort: { field: 'NAME', direction: 'DESC' } })

      fireEvent.click(within(header('Created')).getByRole('button'))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ sort: { field: 'CREATED_AT', direction: 'ASC' } })
      expect(header('Created')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveAttribute('aria-sort', 'none')
    })

    it('goes back to the first page when the sort changes', async () => {
      const stub = stubGraphQL({ Datacenters: datacentersPage(datacenterRows(1, 25), 60) })
      await renderRoute('/datacenters')
      await screen.findByRole('table')

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(2)
      })
      fireEvent.click(within(table()).getByRole('button', { name: /Name/ }))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })

      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0 })
    })
  })

  describe('paging', () => {
    it('walks the pages, 25 rows each, and stops at the ends', async () => {
      const stub = stubGraphQL({
        Datacenters: [
          datacentersPage(datacenterRows(1, 25), 60),
          datacentersPage(datacenterRows(26, 25), 60),
          datacentersPage(datacenterRows(51, 10), 60),
          datacentersPage(datacenterRows(26, 25), 60)
        ]
      })
      await renderRoute('/datacenters')
      await screen.findByRole('table')

      expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Previous page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ offset: 25, limit: 25 })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('51–60 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Next page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ offset: 25 })
    })
  })

  describe('deleting', () => {
    const open = async (replies: Parameters<typeof stubGraphQL>[0]) => {
      const stub = stubGraphQL({ Datacenters: datacentersPage([datacenter(1), datacenter(2)]), ...replies })
      await renderRoute('/datacenters')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Delete datacenter Datacenter 1' }))

      return stub
    }

    it('asks first, names the datacenter, and sends nothing when the admin cancels', async () => {
      const stub = await open({})

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this datacenter?' })
      expect(dialog).toHaveTextContent('Datacenter 1 will be deleted. This cannot be undone.')
      expectDeleteAnswers(dialog, 'Delete datacenter')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenters'])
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
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenters', 'DeleteDatacenter', 'Datacenters'])
      expect(stub.calls[1]).toMatchObject({ variables: { id: 'dc-1' }, authorization: 'Bearer access:tok-1' })
    })

    it('goes on saying so on the page the admin goes to next', async () => {
      await open({ DeleteDatacenter: { data: { deleteDatacenter: true } }, Registrars: { pending: true } })
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))
      await findToast('Deleted Datacenter 1.')

      fireEvent.click(screen.getByRole('link', { name: 'Registrars' }))

      expect(await screen.findByRole('heading', { level: 1, name: 'Registrars' })).toBeInTheDocument()
      expect(shownToasts()).toStrictEqual([['Deleted Datacenter 1.', 'notice']])
    })

    it('says a datacenter that still hosts instance nodes cannot be deleted, and leaves the list alone', async () => {
      const stub = await open({ DeleteDatacenter: refusedWithCode('CONFLICT', 'a message of the service') })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTER_HAS_NODES)
      expect(screen.getByRole('alert')).toHaveTextContent('This datacenter still hosts instance nodes.')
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
      expect(shownToasts()).toStrictEqual([])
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
