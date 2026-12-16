import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  REGISTRAR_DELETE_UNAVAILABLE,
  REGISTRAR_GONE,
  REGISTRAR_HAS_DOMAINS,
  REGISTRARS_LOAD_UNAVAILABLE
} from '@/registrars/messages'

import { fill, press } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { describeListSorting } from '../helpers/listSorting'
import { ICON_DATA_URL, registrar, registrarRows, registrarsPage } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'
import { findToast, shownToasts } from '../helpers/toasts'

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Registrars')

const table = () => screen.getByRole('table', { name: 'Registrars' })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const names = () =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

describe('the registrars page', () => {
  it('lists the registrars, in the shell, and asks for the first page by name', async () => {
    const stub = stubGraphQL({
      Registrars: registrarsPage([registrar(1, { iconDataUrl: ICON_DATA_URL }), registrar(2, { websiteUrl: null })], 2)
    })
    const { container } = await renderRoute('/registrars')

    await screen.findByRole('table', { name: 'Registrars' })
    expect(screen.getByRole('heading', { level: 1, name: 'Registrars' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrars' })).toHaveClass('font-semibold')
    expect(names()).toEqual(['Registrar 1', 'Registrar 2'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Registrars',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { search: null, sort: [], limit: 25, offset: 0 }
    })
    expect(container).toMatchSnapshot()
  })

  it('says it is loading until the first answer', async () => {
    stubGraphQL({ Registrars: { pending: true } })
    await renderRoute('/registrars')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the registrars…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows the website as a link that opens apart, and a dash where there is none', async () => {
    stubGraphQL({ Registrars: registrarsPage([registrar(1), registrar(2, { websiteUrl: null })]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    const link = within(rowOf('Registrar 1')).getByRole('link', { name: 'https://registrar-1.example.test' })
    expect(link).toHaveAttribute('href', 'https://registrar-1.example.test')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    // Cut where it is longer than its room, and whole in its tooltip.
    expect(link).toHaveClass('truncate')
    expect(link).toHaveAttribute('title', 'https://registrar-1.example.test')
    expect(within(rowOf('Registrar 2')).queryByRole('link', { name: /registrar-2/ })).not.toBeInTheDocument()
    expect(within(rowOf('Registrar 2')).getAllByRole('cell')[1]).toHaveTextContent('—')
  })

  // The service refuses such an address and the table now refuses it too: a row written some other way must not become a script.
  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:x',
    'ftp://registrar.example.test',
    'registrar.example.test',
    'HTTPS://REGISTRAR.EXAMPLE.TEST'
  ])('shows %s as plain text unless it is a web address, and never as the href of a link', async (websiteUrl) => {
    stubGraphQL({ Registrars: registrarsPage([registrar(1, { websiteUrl })]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    const row = rowOf('Registrar 1')
    const isWeb = /^https?:\/\//iu.test(websiteUrl)

    expect(within(row).queryAllByRole('link', { name: websiteUrl })).toHaveLength(isWeb ? 1 : 0)
    expect(within(row).getByText(websiteUrl)).toBeInTheDocument()
    for (const link of row.querySelectorAll('a[href]'))
      expect(link.getAttribute('href')).not.toMatch(/^(javascript|data|vbscript):/iu)
  })

  it('shows the created day, and a thumbnail before the name where the registrar has an icon', async () => {
    stubGraphQL({ Registrars: registrarsPage([registrar(1, { iconDataUrl: ICON_DATA_URL }), registrar(2)]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    const [withIcon, without] = [rowOf('Registrar 1'), rowOf('Registrar 2')] as [HTMLElement, HTMLElement]
    expect(within(withIcon).getAllByRole('cell')[2]).toHaveTextContent('28/11/2026')
    expect(withIcon.querySelector('img')).toHaveAttribute('src', ICON_DATA_URL)
    expect(withIcon.querySelector('img')).toHaveAttribute('alt', '')
    expect(without.querySelector('img')).toBeNull()
    // The icon has a room of its own in the name's cell, kept where there is none, so that the names stand in one line.
    for (const row of [withIcon, without]) {
      const [name] = within(row).getAllByRole('cell')
      const room = name?.firstElementChild?.firstElementChild
      expect(room).toHaveClass('size-8', 'shrink-0')
      expect(room?.nextSibling?.textContent).toMatch(/^Registrar \d$/)
    }
    expect(withIcon.querySelector('img')?.closest('td')).toBe(within(withIcon).getAllByRole('cell')[0])
  })

  it('says so when nothing matches', async () => {
    stubGraphQL({ Registrars: registrarsPage([]) })
    await renderRoute('/registrars')

    expect(await screen.findByText('No registrars found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubGraphQL({ Registrars: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/registrars')

    expect(await screen.findByRole('alert')).toHaveTextContent(REGISTRARS_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the registrars…')).not.toBeInTheDocument()
  })

  it('links to the new registrar form and to the edit form of a row', async () => {
    stubGraphQL({ Registrars: registrarsPage([registrar(7)]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    expect(screen.getByRole('link', { name: 'New registrar' })).toHaveAttribute('href', '/registrars/new')
    expectIconButton(screen.getByRole('link', { name: 'New registrar' }), 'New registrar', IconPlus, 'primary')
    expect(screen.getByRole('link', { name: 'Edit registrar Registrar 7' })).toHaveAttribute('href', '/registrars/reg-7/edit')
  })

  it('offers the actions of a row as icons: a link to edit it and a button to delete it', async () => {
    stubGraphQL({ Registrars: registrarsPage([registrar(7)]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    expectIconButton(screen.getByRole('link', { name: 'Edit registrar Registrar 7' }), 'Edit registrar', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete registrar Registrar 7' }), 'Delete registrar', IconTrash)
  })

  it('asks the service again each time it is opened', async () => {
    const stub = stubGraphQL({ Registrars: registrarsPage([registrar(1)]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Registrars' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const stub = stubGraphQL({
        Registrars: [
          registrarsPage(registrarRows(1, 25), 60),
          registrarsPage(registrarRows(1, 1)),
          registrarsPage(registrarRows(1, 25), 60)
        ]
      })
      await renderRoute('/registrars')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(2)
      })

      fill('Search registrars', '  gandi  ')
      press('Search registrars now')
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })
      expect(listCalls(stub.calls)[2]?.variables).toEqual({
        search: 'gandi',
        sort: [],
        limit: 25,
        offset: 0
      })

      fill('Search registrars', '   ')
      press('Search registrars now')
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(4)
      })
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ search: null, offset: 0 })
    })
  })

  describeListSorting({
    operation: 'Registrars',
    table,
    open: async (total) => {
      const stub = stubGraphQL({ Registrars: registrarsPage(registrarRows(1, 25), total) })
      await renderRoute('/registrars')
      await screen.findByRole('table')

      return stub
    },
    columns: [
      ['Name', 'NAME'],
      ['Website', 'WEBSITE_URL'],
      ['Created', 'CREATED_AT']
    ],
    first: ['Name', 'NAME'],
    second: ['Created', 'CREATED_AT']
  })

  describe('paging', () => {
    it('walks the pages, 25 rows each, and stops at the ends', async () => {
      const stub = stubGraphQL({
        Registrars: [
          registrarsPage(registrarRows(1, 25), 60),
          registrarsPage(registrarRows(26, 25), 60),
          registrarsPage(registrarRows(51, 10), 60),
          registrarsPage(registrarRows(26, 25), 60)
        ]
      })
      await renderRoute('/registrars')
      await screen.findByRole('table')

      expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Previous page' }))
      expectOn(screen.getByRole('button', { name: 'Next page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ offset: 25, limit: 25 })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('51–60 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 50 })
      expectOff(screen.getByRole('button', { name: 'Next page' }))
      expectOn(screen.getByRole('button', { name: 'Previous page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ offset: 25 })
    })
  })

  describe('deleting', () => {
    const open = async (replies: Parameters<typeof stubGraphQL>[0]) => {
      const stub = stubGraphQL({ Registrars: registrarsPage([registrar(1), registrar(2)]), ...replies })
      await renderRoute('/registrars')
      await screen.findByRole('table')
      fireEvent.click(screen.getByRole('button', { name: 'Delete registrar Registrar 1' }))

      return stub
    }

    it('asks first, names the registrar, and sends nothing when the admin cancels', async () => {
      const stub = await open({})

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this registrar?' })
      expect(dialog).toHaveTextContent('Registrar 1 will be deleted. This cannot be undone.')
      expectDeleteAnswers(dialog, 'Delete registrar')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Registrars'])
    })

    it('deletes on confirmation, says so, and shows the list as it is now', async () => {
      const stub = await open({
        DeleteRegistrar: { data: { deleteRegistrar: true } },
        Registrars: [registrarsPage([registrar(1), registrar(2)]), registrarsPage([registrar(2)])]
      })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete registrar' }))

      await findToast('Deleted Registrar 1.')
      await waitFor(() => {
        expect(names()).toEqual(['Registrar 2'])
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Registrars', 'DeleteRegistrar', 'Registrars'])
      expect(stub.calls[1]).toMatchObject({ variables: { id: 'reg-1' }, authorization: 'Bearer access:tok-1' })
    })

    it('says a registrar that domains still name cannot be deleted, and leaves the list alone', async () => {
      const stub = await open({ DeleteRegistrar: refusedWithCode('CONFLICT', 'a message of the service') })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete registrar' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(REGISTRAR_HAS_DOMAINS)
      expect(screen.getByRole('alert')).toHaveTextContent('This registrar still has domains.')
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(listCalls(stub.calls)).toHaveLength(1)
    })

    it.each([
      ['a registrar that is already gone', refusedWithCode('NOT_FOUND', 'x'), REGISTRAR_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), REGISTRAR_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, REGISTRAR_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteRegistrar: false } }, REGISTRAR_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s', async (_label, reply, sentence) => {
      await open({ DeleteRegistrar: reply })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete registrar' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(shownToasts()).toStrictEqual([])
    })

    it('replaces an earlier failure with the success that follows it', async () => {
      await open({
        DeleteRegistrar: [refusedWithCode('CONFLICT', 'x'), { data: { deleteRegistrar: true } }]
      })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete registrar' }))
      await screen.findByRole('alert')
      fireEvent.click(screen.getByRole('button', { name: 'Delete registrar Registrar 1' }))
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete registrar' }))

      await findToast('Deleted Registrar 1.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
