import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it, vi } from 'vitest'

import { setAccessToken } from '@/api/tokenStore'
import { PageNote } from '@/components/notes/PageNote'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { CTX_PAGE_NOTE } from '@/notes/context'
import { PAGE_NOTE_READ_UNAVAILABLE, PAGE_NOTE_REFUSED, PAGE_NOTE_SAVE_UNAVAILABLE } from '@/notes/messages'

import { held } from '../../helpers/graphql'
import { expectOff, expectOn } from '../../helpers/icons'
import { clientWithSpy } from '../../helpers/render'

interface Service {
  /** The saved notes, by page. */
  readonly notes: Map<string, string>
  /** The pages written to, with what was sent. */
  readonly saves: { page: string; body: string }[]
  /** The code every read or save is refused with. */
  refuses: { read?: string; save?: string }
  /** A save answers once this has settled. */
  gate?: Promise<void>
  /** A read of a page named here answers once its gate has settled. */
  readonly holds: Map<string, Promise<void>>
  /** A read answers with no data at all, and no error. */
  empty?: boolean
}

/** The two note operations over a map, answering by page: the queue of replies of `stubGraphQL` cannot. */
const notesService = (notes: Record<string, string> = {}): Service => {
  const service: Service = { notes: new Map(Object.entries(notes)), saves: [], refuses: {}, holds: new Map() }

  vi.stubGlobal('fetch', async (_input: unknown, init: RequestInit) => {
    const { operationName, variables } = JSON.parse(String(init.body)) as {
      operationName: string
      variables: { page: string; body: string }
    }
    const saving = operationName === 'SavePageNote'

    if (saving) {
      service.saves.push(variables)
      await service.gate
    } else {
      await service.holds.get(variables.page)
    }

    const code = saving ? service.refuses.save : service.refuses.read
    const headers = { 'content-type': 'application/json' }

    if (code !== undefined) {
      return new Response(JSON.stringify({ data: null, errors: [{ message: 'no', extensions: { code } }] }), { headers })
    }

    if (!saving && service.empty === true) return new Response(JSON.stringify({ data: null }), { headers })

    if (saving) {
      if (variables.body.trim() === '') service.notes.delete(variables.page)
      else service.notes.set(variables.page, variables.body.trim())
    }

    const body = service.notes.get(variables.page)
    const note = body === undefined ? null : { __typename: 'PageNote', page: variables.page, body }

    return new Response(JSON.stringify({ data: saving ? { savePageNote: note } : { pageNote: note } }), { headers })
  })

  return service
}

/** The button on the page at `/clients`, and `go`, which moves it to another page. */
const show = () => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()
  const at = (page: string) => (
    <UrqlProvider value={client}>
      <ToastProvider>
        <PageNote page={page} />
      </ToastProvider>
    </UrqlProvider>
  )
  const view = render(at('/clients'))

  return { go: (page: string) => view.rerender(at(page)) }
}

const noteButton = () => screen.getByRole('button', { name: /^Page note/ })
const popup = () => screen.getByRole('dialog', { name: 'Page note' })
const field = () => screen.getByRole('textbox', { name: 'Note text' })
const saveButton = () => screen.getByRole('button', { name: 'Save note' })
const closeButton = () => screen.getByRole('button', { name: 'Close without saving' })
const read = (body: string) => waitFor(() => expect(field()).toHaveValue(body))
const writable = () => waitFor(() => expect(field()).not.toHaveAttribute('readonly'))
const write = (value: string) => fireEvent.change(field(), { target: { value } })
/** Lets an answer that was let go reach the app. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)))

describe('the note of a page', () => {
  it('has no dot on a page with no note', async () => {
    notesService()
    show()

    await waitFor(() => expect(noteButton()).toHaveAccessibleName('Page note'))
    expect(screen.queryByTestId('note-dot')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows a dot after the word on a page with a note', async () => {
    notesService({ '/clients': 'call back' })
    show()

    const dot = await screen.findByTestId('note-dot')

    expect(noteButton()).toHaveAccessibleName('Page note, this page has one')
    expect(noteButton()).toHaveTextContent('Note')
    expect(noteButton().lastElementChild).toBe(dot)
    expect(dot).toHaveClass('rounded-full')
  })

  it('opens with the saved text and the focus in it, on squared paper', async () => {
    notesService({ '/clients': 'call back' })
    show()
    fireEvent.click(noteButton())

    await read('call back')
    expect(field()).toHaveFocus()
    expect(field()).toHaveClass('squared-paper')
    expect(field()).toHaveAttribute('maxlength', '10000')
    expect(popup()).toHaveTextContent('Note /clients')
  })

  it('saves, closes and puts the dot, and takes it away when saved blank', async () => {
    const service = notesService()
    show()
    fireEvent.click(noteButton())
    await writable()
    expect(field()).toHaveValue('')
    write('ring Monday')
    fireEvent.click(saveButton())

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(service.saves).toEqual([{ page: '/clients', body: 'ring Monday' }])
    expect(await screen.findByTestId('note-dot')).toBeInTheDocument()

    fireEvent.click(noteButton())
    await read('ring Monday')
    write('')
    fireEvent.click(saveButton())

    await waitFor(() => expect(screen.queryByTestId('note-dot')).not.toBeInTheDocument())
  })

  it('closes without saving, and keeps the note as it was', async () => {
    const service = notesService({ '/clients': 'call back' })
    show()
    fireEvent.click(noteButton())
    await read('call back')
    write('call back tomorrow')
    fireEvent.click(closeButton())

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(service.saves).toEqual([])

    fireEvent.click(noteButton())
    await read('call back')
  })

  it.each([
    ['BAD_USER_INPUT', PAGE_NOTE_REFUSED],
    ['INTERNAL_SERVER_ERROR', PAGE_NOTE_SAVE_UNAVAILABLE]
  ])('keeps the text of a save refused as %s, and says why', async (code, sentence) => {
    const service = notesService()
    service.refuses = { save: code }
    show()
    fireEvent.click(noteButton())
    await writable()
    write('ring')
    fireEvent.click(saveButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(field()).toHaveValue('ring')
    expectOn(saveButton())
    expectOn(closeButton())
  })

  it('lets no press through while a save is under way', async () => {
    const service = notesService()
    let answer = () => {}
    service.gate = new Promise((resolve) => {
      answer = resolve
    })
    show()
    fireEvent.click(noteButton())
    await writable()
    write('ring')
    fireEvent.click(saveButton())

    expectOff(saveButton())
    expectOff(closeButton())
    expect(field()).toHaveAttribute('readonly')

    answer()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('saves nothing over a note it could not read', async () => {
    const service = notesService({ '/clients': 'call back' })
    service.refuses = { read: 'INTERNAL_SERVER_ERROR' }
    show()
    fireEvent.click(noteButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(PAGE_NOTE_READ_UNAVAILABLE)
    expect(field()).toHaveAttribute('readonly')
    expectOff(saveButton())
  })

  it('follows the admin to another page while nothing is typed, and stays with the page it is written on after', async () => {
    const service = notesService({ '/clients': 'of the clients', '/domains': 'of the domains' })
    const { go } = show()
    fireEvent.click(noteButton())
    await read('of the clients')

    go('/domains')
    await read('of the domains')
    write('of the domains!')

    go('/clients')
    fireEvent.click(noteButton())
    expect(field()).toHaveValue('of the domains!')
    expect(popup()).toHaveTextContent('Note /domains')

    fireEvent.click(saveButton())
    await waitFor(() => expect(service.saves).toEqual([{ page: '/domains', body: 'of the domains!' }]))
  })

  it('follows again once the typed text is taken back', async () => {
    notesService({ '/clients': 'a', '/domains': 'b' })
    const { go } = show()
    fireEvent.click(noteButton())
    await read('a')
    write('ax')
    go('/domains')
    expect(field()).toHaveValue('ax')

    write('a')
    await read('b')
  })

  it('is dragged by its head, never out of reach, and keeps its place for the next opening', async () => {
    notesService()
    show()
    fireEvent.click(noteButton())
    const head = screen.getByRole('heading', { level: 2 })

    expect(popup()).toHaveStyle({ left: '656px', top: '64px', width: '360px', height: '288px' })

    fireEvent.pointerDown(head, { clientX: 700, clientY: 70 })
    fireEvent.pointerMove(window, { clientX: 650, clientY: 100 })
    expect(popup()).toHaveStyle({ left: '606px', top: '94px' })

    fireEvent.pointerMove(window, { clientX: -2000, clientY: -2000 })
    expect(popup()).toHaveStyle({ left: '0px', top: '0px' })
    fireEvent.pointerMove(window, { clientX: 3000, clientY: 3000 })
    expect(popup()).toHaveStyle({ left: '944px', top: '728px' })

    fireEvent.pointerUp(window)
    fireEvent.pointerMove(window, { clientX: 0, clientY: 0 })
    expect(popup()).toHaveStyle({ left: '944px', top: '728px' })

    fireEvent.click(closeButton())
    fireEvent.click(noteButton())
    expect(popup()).toHaveStyle({ left: '944px', top: '728px' })
  })

  it('is not dragged by a button of its head, and lets go when the press is taken away', async () => {
    notesService()
    show()
    fireEvent.click(noteButton())

    fireEvent.pointerDown(closeButton(), { clientX: 700, clientY: 70 })
    fireEvent.pointerMove(window, { clientX: 100, clientY: 100 })
    expect(popup()).toHaveStyle({ left: '656px', top: '64px' })

    fireEvent.pointerDown(screen.getByRole('heading', { level: 2 }), { clientX: 700, clientY: 70 })
    fireEvent.pointerCancel(window)
    fireEvent.pointerMove(window, { clientX: 100, clientY: 100 })
    expect(popup()).toHaveStyle({ left: '656px', top: '64px' })
  })

  it('is resized by its corner, between a size to write in and the edge of the window', async () => {
    notesService()
    show()
    fireEvent.click(noteButton())
    const corner = screen.getByTitle('Drag to resize')

    // The press is kept from the browser, which would otherwise select the text under the pointer.
    expect(fireEvent.pointerDown(corner, { clientX: 1000, clientY: 350 })).toBe(false)
    fireEvent.pointerMove(window, { clientX: 990, clientY: 400 })
    expect(popup()).toHaveStyle({ width: '350px', height: '338px' })

    fireEvent.pointerMove(window, { clientX: 3000, clientY: 3000 })
    expect(popup()).toHaveStyle({ width: '368px', height: '704px' })
    fireEvent.pointerMove(window, { clientX: 0, clientY: 0 })
    expect(popup()).toHaveStyle({ width: '240px', height: '160px' })
    fireEvent.pointerUp(window)
  })

  it('is narrower on a narrow window, with the same margin at both sides', () => {
    vi.stubGlobal('innerWidth', 300)
    notesService()
    show()
    fireEvent.click(noteButton())

    expect(popup()).toHaveStyle({ left: '8px', width: '284px' })
  })

  it('stays where it is when its button is pressed again', () => {
    notesService()
    show()
    fireEvent.click(noteButton())
    vi.stubGlobal('innerWidth', 500)
    fireEvent.click(noteButton())

    expect(popup()).toHaveStyle({ left: '656px', top: '64px' })
  })

  it('reads the note anew at each opening, whatever was read before', async () => {
    const service = notesService({ '/clients': 'call back' })
    show()
    await screen.findByTestId('note-dot')
    service.notes.set('/clients', 'called back')
    fireEvent.click(noteButton())

    await read('called back')
  })

  it('reads an answer with no data as no note', async () => {
    const service = notesService({ '/clients': 'call back' })
    service.empty = true
    show()
    fireEvent.click(noteButton())

    await writable()
    expect(field()).toHaveValue('')
  })

  it('shows nothing, and takes no text, until the note of the page is read', async () => {
    const service = notesService({ '/clients': 'of the clients', '/domains': 'of the domains' })
    const domains = held()
    service.holds.set('/domains', domains.gate)
    const { go } = show()
    fireEvent.click(noteButton())

    expect(field()).toHaveValue('')
    expect(field()).toHaveAttribute('readonly')
    await read('of the clients')

    go('/domains')
    expect(field()).toHaveValue('')
    expect(field()).toHaveAttribute('readonly')
    expectOff(saveButton())

    domains.release()
    await read('of the domains')
    expectOn(saveButton())
  })

  it('drops the answer for a page the admin has left', async () => {
    const service = notesService({ '/clients': 'of the clients', '/domains': 'of the domains' })
    const clients = held()
    service.holds.set('/clients', clients.gate)
    const { go } = show()
    fireEvent.click(noteButton())
    go('/domains')
    await read('of the domains')

    clients.release()
    await settle()

    expect(field()).toHaveValue('of the domains')
    expect(field()).not.toHaveAttribute('readonly')
  })

  it('no longer says a note could not be read once it was', async () => {
    const service = notesService({ '/clients': 'call back', '/domains': 'of the domains' })
    service.refuses = { read: 'INTERNAL_SERVER_ERROR' }
    const { go } = show()
    fireEvent.click(noteButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not read the note. Close it and open it again.')

    service.refuses = {}
    go('/domains')
    await read('of the domains')
    go('/clients')
    await read('call back')

    expect(screen.queryByText(PAGE_NOTE_READ_UNAVAILABLE)).not.toBeInTheDocument()
  })

  it('takes the sentence of a refused save away as the next one works', async () => {
    const service = notesService()
    service.refuses = { save: 'INTERNAL_SERVER_ERROR' }
    show()
    fireEvent.click(noteButton())
    await writable()
    write('ring')
    fireEvent.click(saveButton())
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save the note. Try again in a moment.')

    service.refuses = {}
    fireEvent.click(saveButton())

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('opens on the page shown after it was closed with text typed in it', async () => {
    notesService({ '/clients': 'a', '/domains': 'b' })
    const { go } = show()
    fireEvent.click(noteButton())
    await read('a')
    write('ax')
    fireEvent.click(closeButton())
    go('/domains')
    fireEvent.click(noteButton())

    await read('b')
    expect(popup()).toHaveTextContent('Note /domains')
  })

  // A page with no note answers `null`, which names no type: without this name urql would keep that answer.
  it('names the type of a note to urql by hand', () => {
    expect(CTX_PAGE_NOTE.additionalTypenames).toStrictEqual(['PageNote'])
  })
})
