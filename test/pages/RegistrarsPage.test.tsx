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
    .map((row) => within(row).getAllByRole('cell')[1]?.textContent)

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
      variables: { search: null, sort: { field: 'NAME', direction: 'ASC' }, limit: 25, offset: 0 }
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
    expect(within(rowOf('Registrar 2')).queryByRole('link', { name: /registrar-2/ })).not.toBeInTheDocument()
    expect(within(rowOf('Registrar 2')).getAllByRole('cell')[2]).toHaveTextContent('—')
  })

  it('shows the created day, and a thumbnail where the registrar has an icon', async () => {
    stubGraphQL({ Registrars: registrarsPage([registrar(1, { iconDataUrl: ICON_DATA_URL }), registrar(2)]) })
    await renderRoute('/registrars')
    await screen.findByRole('table')

    const [withIcon, without] = [rowOf('Registrar 1'), rowOf('Registrar 2')] as [HTMLElement, HTMLElement]
    expect(within(withIcon).getAllByRole('cell')[3]).toHaveTextContent('2026-11-28')
    expect(withIcon.querySelector('img')).toHaveAttribute('src', ICON_DATA_URL)
    expect(withIcon.querySelector('img')).toHaveAttribute('alt', '')
    expect(without.querySelector('img')).toBeNull()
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
        sort: { field: 'NAME', direction: 'ASC' },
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

  describe('sorting', () => {
    it('sorts by a header, flips it on the second click, and says which way it goes', async () => {
      const stub = stubGraphQL({ Registrars: registrarsPage(registrarRows(1, 2)) })
      await renderRoute('/registrars')
      await screen.findByRole('table')

      const header = (name: string) => within(table()).getByRole('columnheader', { name })
      expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveTextContent(/^Name▲$/)
      expect(header('Created')).toHaveAttribute('aria-sort', 'none')
      expect(header('Created')).toHaveTextContent(/^Created$/)
      expect(header('Website')).not.toHaveAttribute('aria-sort')
      expect(header('Icon')).not.toHaveAttribute('aria-sort')
      expect(header('Actions')).not.toHaveAttribute('aria-sort')

      fireEvent.click(within(header('Name')).getByRole('button'))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(2)
      })
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ sort: { field: 'NAME', direction: 'DESC' } })
      expect(header('Name')).toHaveAttribute('aria-sort', 'descending')
      expect(header('Name')).toHaveTextContent(/^Name▼$/)

      fireEvent.click(within(header('Created')).getByRole('button'))
      await waitFor(() => {
        expect(listCalls(stub.calls)).toHaveLength(3)
      })
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ sort: { field: 'CREATED_AT', direction: 'ASC' } })
      expect(header('Created')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Created')).toHaveTextContent(/^Created▲$/)
      expect(header('Name')).toHaveAttribute('aria-sort', 'none')
      expect(header('Name')).toHaveTextContent(/^Name$/)
    })

    it('goes back to the first page when the sort changes', async () => {
      const stub = stubGraphQL({ Registrars: registrarsPage(registrarRows(1, 25), 60) })
      await renderRoute('/registrars')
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
