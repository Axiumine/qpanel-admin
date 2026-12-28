import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import {
  CLIENT_ARCHIVE_UNAVAILABLE,
  CLIENT_DELETE_UNAVAILABLE,
  CLIENT_GONE,
  CLIENT_HOLDS_DOMAINS,
  CLIENT_LOAD_UNAVAILABLE,
  CLIENT_UNARCHIVE_UNAVAILABLE,
  NOTE_DELETE_UNAVAILABLE,
  NOTE_GONE,
  NOTE_REFUSED,
  NOTE_SAVE_UNAVAILABLE
} from '@/clients/messages'
import { IconArchive, IconPen, IconTrash, IconUnarchive } from '@/components/ui/icons'

import { clientReply, clientsPage, EMPTY_FIELDS, note } from '../helpers/clients'
import { cancelDeletion } from '../helpers/dialogs'
import { clientDomain } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectIconButton, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'

const ARCHIVED_AT = '2026-11-30T08:00:00.000Z'
/** The buttons of a note of the fixtures, which are all written at the same moment. */
const EDIT = 'Edit note of 28/11/2026, 09:30:00 UTC'
const DELETE = 'Delete note of 28/11/2026, 09:30:00 UTC'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const waitForCalls = async (calls: readonly GraphQLCall[], name: string, count: number) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })
}

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Client: clientReply(), ...replies })
  const rendered = await renderRoute('/clients/cli-1')
  await screen.findByRole('heading', { level: 1, name: 'Acme S.r.l.' })

  return { stub, ...rendered }
}

const confirm = async (name: string) => {
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name })).getByRole('button', {
      name: `Delete ${name.slice('Delete this '.length, -1)}`
    })
  )
}

describe('the client page', () => {
  it('shows the client with every field in its group, inside the shell', async () => {
    const stub = stubGraphQL({ Client: clientReply({ notes: [note(1), note(2)] }) })
    const { container } = await renderRoute('/clients/cli-1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Acme S.r.l.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Client',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'cli-1' }
    })
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('link', { name: 'Edit client' }), 'Edit client', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Archive client' }), 'Archive client', IconArchive)
    expectIconButton(screen.getByRole('button', { name: 'Delete client' }), 'Delete client', IconTrash)
    expectSaveButton(screen.getByRole('button', { name: 'Save new note' }), 'Save new note')
  })

  it('lists the lines of each group under its heading', async () => {
    await open()

    const lines = (group: string) =>
      within(screen.getByRole('region', { name: group }))
        .getAllByRole('term')
        .map((term) => [term.textContent, term.nextElementSibling?.textContent])

    expect(lines('Identity')).toEqual([
      ['Legal name', 'Acme S.r.l.'],
      ['Trading name', 'Acme'],
      ['VAT number', 'IT01234567890'],
      ['Tax code', 'RSSMRA80A01H501U']
    ])
    expect(lines('Address')).toEqual([
      ['Address', 'Via Roma 1'],
      ['Postal code', '00100'],
      ['City', 'Roma'],
      ['Province', 'RM'],
      ['Country code', 'IT']
    ])
    expect(lines('Contacts')).toEqual([
      ['Email', 'info@acme.example.test'],
      ['Phone', '+39 06 1234567'],
      ['Certified email (PEC)', 'acme@pec.example.test'],
      ['Contact name', 'Mario Rossi'],
      ['Contact phone', '+39 333 1234567'],
      ['Contact email', 'mario@acme.example.test']
    ])
    expect(lines('Billing')).toEqual([
      ['Billing email', 'billing@acme.example.test'],
      ['SDI code', 'ABC1234'],
      ['IBAN', 'IT60X0542811101000000123456'],
      ['Billing address', 'Via Milano 2'],
      ['Billing postal code', '20100'],
      ['Billing city', 'Milano'],
      ['Billing province', 'MI'],
      ['Billing country code', 'IT']
    ])
    expect(screen.getByText('Created 28/11/2026. Last changed 29/11/2026.')).toBeInTheDocument()
  })

  it('shows a dash for every field the client has no value for', async () => {
    stubGraphQL({ Client: clientReply({ ...EMPTY_FIELDS, legalName: 'Acme S.r.l.' }) })
    await renderRoute('/clients/cli-1')

    await screen.findByRole('region', { name: 'Billing' })
    const values = screen.getAllByRole('definition').map((definition) => definition.textContent)
    expect(values).toHaveLength(23)
    expect(values.filter((value) => value === '—')).toHaveLength(22)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Acme S.r.l.')
  })

  it('says it is loading until the client is read', async () => {
    stubGraphQL({ Client: { pending: true } })
    await renderRoute('/clients/cli-1')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the client…')
    expect(screen.queryByRole('link', { name: 'Edit client' })).not.toBeInTheDocument()
  })

  it.each([
    ['a client that is gone', 'NOT_FOUND', CLIENT_GONE],
    ['any other refusal', 'INTERNAL', CLIENT_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows nothing else', async (_label, code, sentence) => {
    stubGraphQL({ Client: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/clients/cli-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the client…')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Identity' })).not.toBeInTheDocument()
  })

  it('links to the edit form', async () => {
    await open()

    expect(screen.getByRole('link', { name: 'Edit client' })).toHaveAttribute('href', '/clients/cli-1/edit')
  })

  it('asks the service again each time it is opened', async () => {
    const { stub, router } = await open({ Clients: clientsPage([]) })

    fireEvent.click(screen.getByRole('link', { name: 'Clients' }))
    await screen.findByRole('table', { name: 'Clients' })
    await router.navigate({ to: '/clients/$id', params: { id: 'cli-1' } })
    await screen.findByRole('heading', { level: 1, name: 'Acme S.r.l.' })

    expect(callsOf(stub.calls, 'Client')).toHaveLength(2)
  })

  describe('archiving', () => {
    it('archives the client, and shows it archived with the way back', async () => {
      const { stub } = await open({
        Client: [clientReply(), clientReply({ archivedAt: ARCHIVED_AT })],
        ArchiveClient: { data: { archiveClient: { id: 'cli-1', archivedAt: ARCHIVED_AT } } }
      })
      expect(screen.queryByText(/Archived on/)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Unarchive client' })).not.toBeInTheDocument()

      press('Archive client')

      expect(await screen.findByText('Archived on 30/11/2026.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Unarchive client' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Archive client' })).not.toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Client', 'ArchiveClient', 'Client'])
      expect(stub.calls[1]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'cli-1' }
      })
    })

    it('unarchives an archived client', async () => {
      const { stub } = await open({
        Client: [clientReply({ archivedAt: ARCHIVED_AT }), clientReply()],
        UnarchiveClient: { data: { unarchiveClient: { id: 'cli-1', archivedAt: null } } }
      })
      expect(screen.getByText('Archived on 30/11/2026.')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Archive client' })).not.toBeInTheDocument()

      expectIconButton(screen.getByRole('button', { name: 'Unarchive client' }), 'Unarchive client', IconUnarchive)
      press('Unarchive client')

      expect(await screen.findByRole('button', { name: 'Archive client' })).toBeInTheDocument()
      expect(screen.queryByText(/Archived on/)).not.toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Client', 'UnarchiveClient', 'Client'])
      expect(stub.calls[1]?.variables).toEqual({ id: 'cli-1' })
    })

    it.each([
      ['a client that is gone', refusedWithCode('NOT_FOUND', 'x'), CLIENT_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), CLIENT_ARCHIVE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, CLIENT_ARCHIVE_UNAVAILABLE]
    ])('says its own sentence for %s, and does not read the client again', async (_label, reply, sentence) => {
      const { stub } = await open({ ArchiveClient: reply })

      press('Archive client')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(callsOf(stub.calls, 'Client')).toHaveLength(1)
      expect(screen.queryByRole('button', { name: 'Archive client instead' })).not.toBeInTheDocument()
    })

    it.each([
      ['a client that is gone', refusedWithCode('NOT_FOUND', 'x'), CLIENT_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), CLIENT_UNARCHIVE_UNAVAILABLE]
    ])('says its own sentence when unarchiving meets %s', async (_label, reply, sentence) => {
      const { stub } = await open({ Client: clientReply({ archivedAt: ARCHIVED_AT }), UnarchiveClient: reply })

      press('Unarchive client')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(callsOf(stub.calls, 'Client')).toHaveLength(1)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      await open({
        Client: [clientReply(), clientReply({ archivedAt: ARCHIVED_AT })],
        ArchiveClient: [refusedWithCode('INTERNAL', 'x'), { data: { archiveClient: { id: 'cli-1', archivedAt: ARCHIVED_AT } } }]
      })

      press('Archive client')
      await screen.findByRole('alert')
      press('Archive client')

      await screen.findByText('Archived on 30/11/2026.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('deleting', () => {
    it('asks first, names the client and its notes, and sends nothing when the admin cancels', async () => {
      const { stub } = await open()

      fireEvent.click(screen.getByRole('button', { name: 'Delete client' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this client?' })
      expect(dialog).toHaveTextContent('Acme S.r.l. and its notes will be deleted. This cannot be undone.')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
    })

    it('deletes on confirmation and goes back to the list', async () => {
      const { stub, router } = await open({ DeleteClient: { data: { deleteClient: true } }, Clients: clientsPage([]) })

      fireEvent.click(screen.getByRole('button', { name: 'Delete client' }))
      await confirm('Delete this client?')

      await screen.findByRole('table', { name: 'Clients' })
      expect(router.state.location.pathname).toBe('/clients')
      // The bin went with its page: the focus is on the heading of the one that came.
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Clients' }))
      })
      expect(stub.calls[1]).toMatchObject({
        operationName: 'DeleteClient',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'cli-1' }
      })
    })

    it('says a client that holds domains cannot be deleted, and offers to archive it right there', async () => {
      const { stub } = await open({
        Client: [clientReply(), clientReply({ archivedAt: ARCHIVED_AT })],
        DeleteClient: refusedWithCode('CONFLICT', 'a message of the service'),
        ArchiveClient: { data: { archiveClient: { id: 'cli-1', archivedAt: ARCHIVED_AT } } }
      })

      fireEvent.click(screen.getByRole('button', { name: 'Delete client' }))
      await confirm('Delete this client?')

      expect(await screen.findByRole('alert')).toHaveTextContent(CLIENT_HOLDS_DOMAINS)
      expect(screen.getByRole('alert')).toHaveTextContent('This client holds domains: archive it instead.')
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'Client')).toHaveLength(1)

      expectIconButton(
        screen.getByRole('button', { name: 'Archive client instead' }),
        'Archive client instead',
        IconArchive,
        'primary'
      )
      press('Archive client instead')

      await screen.findByText('Archived on 30/11/2026.')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Archive client instead' })).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'ArchiveClient')).toHaveLength(1)
    })

    it('offers no archive button for a client that is archived already', async () => {
      await open({ Client: clientReply({ archivedAt: ARCHIVED_AT }), DeleteClient: refusedWithCode('CONFLICT', 'x') })

      fireEvent.click(screen.getByRole('button', { name: 'Delete client' }))
      await confirm('Delete this client?')

      expect(await screen.findByRole('alert')).toHaveTextContent(CLIENT_HOLDS_DOMAINS)
      expect(screen.queryByRole('button', { name: 'Archive client instead' })).not.toBeInTheDocument()
    })

    it.each([
      ['a client that is gone', refusedWithCode('NOT_FOUND', 'x'), CLIENT_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), CLIENT_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, CLIENT_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteClient: false } }, CLIENT_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and offers no archive button', async (_label, reply, sentence) => {
      const { router } = await open({ DeleteClient: reply })

      fireEvent.click(screen.getByRole('button', { name: 'Delete client' }))
      await confirm('Delete this client?')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByRole('button', { name: 'Archive client instead' })).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/clients/cli-1')
    })
  })

  describe('the domains', () => {
    it('says there are none', async () => {
      await open()

      const domains = within(screen.getByRole('region', { name: 'Domains' }))
      expect(domains.getByRole('heading', { level: 2, name: 'Domains' })).toBeInTheDocument()
      expect(domains.getByText('No domains.')).toBeInTheDocument()
      expect(domains.queryByRole('list')).not.toBeInTheDocument()
    })

    it('lists them in the order the service gave, each a link with its day and the time left', async () => {
      await open({
        Client: clientReply({
          domains: [
            clientDomain(2, { daysToExpiry: -2, expiresOn: '2026-11-26' }),
            clientDomain(1, { name: 'xn--mller-kva.de', unicodeName: 'müller.de' })
          ]
        })
      })

      const items = within(screen.getByRole('list', { name: 'Client domains' })).getAllByRole('listitem')
      expect(items.map((item) => item.textContent)).toEqual([
        'domain-2.example.testExpires 26/11/2026Expired 2 days ago',
        'müller.deExpires 15/03/2027107 days'
      ])
      expect(within(items[0] as HTMLElement).getByRole('link')).toHaveAttribute('href', '/domains/dom-2')
      expect(within(items[0] as HTMLElement).getByRole('link')).not.toHaveAttribute('title')
      expect(within(items[1] as HTMLElement).getByRole('link')).toHaveAttribute('title', 'xn--mller-kva.de')
      expect(within(items[0] as HTMLElement).getByText('Expired 2 days ago')).toHaveClass('bg-danger')
      expect(screen.queryByText('No domains.')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'LAN websites' })).not.toBeInTheDocument()
    })

    it('lists its LAN websites apart from them, each a link with no day to expire', async () => {
      await open({
        Client: clientReply({
          domains: [
            clientDomain(1),
            clientDomain(2, {
              kind: 'LAN',
              name: 'xn--mller-kva.lan',
              unicodeName: 'müller.lan',
              expiresOn: null,
              daysToExpiry: null
            })
          ]
        })
      })

      const websites = screen.getByRole('region', { name: 'LAN websites' })
      const items = within(screen.getByRole('list', { name: 'Client LAN websites' })).getAllByRole('listitem')

      expect(within(websites).getByRole('heading', { level: 2, name: 'LAN websites' })).toHaveClass('mb-4', 'text-lg')
      expect(websites).toHaveClass('rounded-box', 'border', 'bg-surface', 'p-6')
      expect(items.map((item) => item.textContent)).toEqual(['müller.lan'])
      expect(items[0]).toHaveClass('text-sm')
      expect(within(items[0] as HTMLElement).getByRole('link')).toHaveAttribute('href', '/domains/dom-2')
      expect(within(items[0] as HTMLElement).getByRole('link')).toHaveAttribute('title', 'xn--mller-kva.lan')
      expect(screen.getByRole('list', { name: 'Client LAN websites' })).toHaveClass('flex', 'flex-col', 'gap-2')
      expect(within(screen.getByRole('list', { name: 'Client domains' })).getAllByRole('listitem')).toHaveLength(1)
    })
  })

  describe('the notes', () => {
    it('says there are none, and offers the form', async () => {
      await open()

      const notes = within(screen.getByRole('region', { name: 'Notes' }))
      expect(notes.getByRole('heading', { level: 2, name: 'Notes' })).toBeInTheDocument()
      expect(notes.getByText('No notes yet.')).toBeInTheDocument()
      expect(notes.queryByRole('list')).not.toBeInTheDocument()
      expect(notes.getByLabelText('New note')).toHaveValue('')
    })

    it('lists them in the order the service answers, newest first, each with its day', async () => {
      await open({
        Client: clientReply({
          notes: [note(2, { body: 'Second\nline', createdAt: '2026-11-29T10:00:00.000Z' }), note(1)]
        })
      })

      const items = within(screen.getByRole('list', { name: 'Client notes' })).getAllByRole('listitem')
      expect(items.map((item) => item.querySelector('p')?.textContent)).toEqual(['Second\nline', 'Note 1'])
      expect(items.map((item) => item.querySelectorAll('p')[1]?.textContent)).toEqual(['29/11/2026', '28/11/2026'])
      expect(screen.queryByText('No notes yet.')).not.toBeInTheDocument()
    })

    describe('adding one', () => {
      it('sends the trimmed body to this client, empties the form and shows the note', async () => {
        const { stub } = await open({
          Client: [clientReply(), clientReply({ notes: [note(1, { body: 'Called back' })] })],
          AddClientNote: { data: { addClientNote: { id: 'note-1' } } }
        })

        fill('New note', '  Called back  ')
        press('Save new note')

        expect(await screen.findByText('Called back')).toBeInTheDocument()
        expect(screen.getByLabelText('New note')).toHaveValue('')
        expect(screen.queryByText('No notes yet.')).not.toBeInTheDocument()
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client', 'AddClientNote', 'Client'])
        expect(stub.calls[1]).toMatchObject({
          url: ENDPOINT.adminResource,
          authorization: 'Bearer access:tok-1',
          variables: { idClient: 'cli-1', body: 'Called back' }
        })
      })

      it('asks for something to be written, and sends nothing', async () => {
        const { stub } = await open()

        fill('New note', '   ')
        press('Save new note')

        expect(await screen.findByText('Write something first.')).toBeInTheDocument()
        expect(screen.getByLabelText('New note')).toBeInvalid()
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
      })

      it('holds the body to 10000 characters, and sends nothing past them', async () => {
        const { stub } = await open()

        fill('New note', 'n'.repeat(10_001))
        press('Save new note')

        expect(await screen.findByText('A note is at most 10000 characters.')).toBeInTheDocument()
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
      })

      it.each([
        ['a body the service refused', 'BAD_USER_INPUT', NOTE_REFUSED],
        ['a client that is gone', 'NOT_FOUND', NOTE_GONE],
        ['any other refusal', 'INTERNAL', NOTE_SAVE_UNAVAILABLE]
      ])('says its own sentence for %s, keeps what was typed and reads nothing again', async (_label, code, sentence) => {
        const { stub } = await open({ AddClientNote: refusedWithCode(code, 'a message of the service') })

        fill('New note', 'Called back')
        press('Save new note')

        expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
        expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
        expect(screen.getByLabelText('New note')).toHaveValue('Called back')
        expect(callsOf(stub.calls, 'Client')).toHaveLength(1)
      })

      it('drops the sentence of a refusal when the next try works', async () => {
        await open({
          Client: [clientReply(), clientReply({ notes: [note(1)] })],
          AddClientNote: [refusedWithCode('INTERNAL', 'x'), { data: { addClientNote: { id: 'note-1' } } }]
        })

        fill('New note', 'Called back')
        press('Save new note')
        await screen.findByRole('alert')
        press('Save new note')

        await screen.findByText('Note 1')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('keeps the button off while the request is in flight', async () => {
        let release: () => void = () => undefined
        const gate = new Promise<void>((resolve) => {
          release = resolve
        })
        await open({ AddClientNote: { data: { addClientNote: { id: 'note-1' } }, gate } })

        fill('New note', 'Called back')
        press('Save new note')

        await waitFor(() => {
          expectSaveOff(screen.getByRole('button', { name: 'Save new note' }))
        })
        release()
        await waitFor(() => {
          expectSaveOn(screen.getByRole('button', { name: 'Save new note' }))
        })
      })
    })

    describe('the actions of a note', () => {
      it('have names of their own for two notes of one day, which both show that day', async () => {
        await open({ Client: clientReply({ notes: [note(2, { createdAt: '2026-11-28T17:05:09.000Z' }), note(1)] }) })
        const list = screen.getByRole('list', { name: 'Client notes' })

        expect(
          within(list)
            .getAllByRole('button')
            .map((button) => button.getAttribute('aria-label'))
        ).toEqual(['Edit note of 28/11/2026, 17:05:09 UTC', 'Delete note of 28/11/2026, 17:05:09 UTC', EDIT, DELETE])
        expect(within(list).getAllByText('28/11/2026')).toHaveLength(2)
      })

      it('are icons, named after the moment each note was written', async () => {
        await open({ Client: clientReply({ notes: [note(2, { createdAt: '2026-11-29T10:00:00.000Z' }), note(1)] }) })
        const notes = within(screen.getByRole('list', { name: 'Client notes' }))

        expectIconButton(notes.getByRole('button', { name: 'Edit note of 29/11/2026, 10:00:00 UTC' }), 'Edit note', IconPen)
        expectIconButton(
          notes.getByRole('button', { name: 'Delete note of 29/11/2026, 10:00:00 UTC' }),
          'Delete note',
          IconTrash
        )
        expectIconButton(notes.getByRole('button', { name: EDIT }), 'Edit note', IconPen)
        expectIconButton(notes.getByRole('button', { name: DELETE }), 'Delete note', IconTrash)
      })
    })

    describe('editing one', () => {
      const withNotes = (...notes: unknown[]) => ({ Client: clientReply({ notes }) })
      const item = (index: number) =>
        within(within(screen.getByRole('list', { name: 'Client notes' })).getAllByRole('listitem')[index] as HTMLElement)

      it('turns the text into a form, and back when the admin cancels, with what they typed dropped', async () => {
        const { stub } = await open(withNotes(note(2), note(1)))

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        expect(item(0).getByLabelText('Note')).toHaveValue('Note 2')
        expect(item(0).queryByRole('button', { name: EDIT })).not.toBeInTheDocument()
        expect(item(1).queryByLabelText('Note')).not.toBeInTheDocument()
        expectSaveButton(screen.getByRole('button', { name: 'Save note' }), 'Save note')
        expectFormCross(screen.getByRole('button', { name: 'Cancel editing note' }), 'Cancel editing note')

        fill('Note', 'Something else')
        fireEvent.click(item(0).getByRole('button', { name: 'Cancel editing note' }))
        expect(item(0).getByText('Note 2')).toBeInTheDocument()
        expect(item(0).queryByLabelText('Note')).not.toBeInTheDocument()

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        expect(item(0).getByLabelText('Note')).toHaveValue('Note 2')
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
      })

      // The note was rewritten somewhere else (a second tab) and the page has read it again: the form starts from that, and
      // saving it unchanged cannot put the old text back.
      it('starts from the text as it is now, when it changed since the page was first read', async () => {
        const { stub } = await open({
          Client: [
            clientReply({ notes: [note(1, { body: 'First text' })] }),
            clientReply({ notes: [note(2), note(1, { body: 'Rewritten elsewhere' })] })
          ],
          AddClientNote: { data: { addClientNote: { id: 'note-2' } } },
          UpdateClientNote: { data: { updateClientNote: { id: 'note-1' } } }
        })
        fill('New note', 'Another')
        press('Save new note')
        await screen.findByText('Rewritten elsewhere')

        fireEvent.click(item(1).getByRole('button', { name: EDIT }))
        expect(item(1).getByLabelText('Note')).toHaveValue('Rewritten elsewhere')
        fireEvent.click(item(1).getByRole('button', { name: 'Save note' }))

        await waitForCalls(stub.calls, 'UpdateClientNote', 1)
        expect(callsOf(stub.calls, 'UpdateClientNote')[0]?.variables).toEqual({ id: 'note-1', body: 'Rewritten elsewhere' })
      })

      it('forgets what was missing when the admin cancels and edits again', async () => {
        await open(withNotes(note(1)))
        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        fill('Note', ' ')
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))
        await item(0).findByText('Write something first.')

        fireEvent.click(item(0).getByRole('button', { name: 'Cancel editing note' }))
        fireEvent.click(item(0).getByRole('button', { name: EDIT }))

        expect(item(0).queryByText('Write something first.')).not.toBeInTheDocument()
        expect(item(0).getByLabelText('Note')).toHaveValue('Note 1')
        expect(item(0).getByLabelText('Note')).toBeValid()
      })

      it('sends the trimmed body, closes the form and shows the note as it is now', async () => {
        const { stub } = await open({
          Client: [clientReply({ notes: [note(1)] }), clientReply({ notes: [note(1, { body: 'Rewritten' })] })],
          UpdateClientNote: { data: { updateClientNote: { id: 'note-1' } } }
        })

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        fill('Note', '  Rewritten  ')
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))

        expect(await screen.findByText('Rewritten')).toBeInTheDocument()
        expect(screen.queryByLabelText('Note')).not.toBeInTheDocument()
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client', 'UpdateClientNote', 'Client'])
        expect(stub.calls[1]).toMatchObject({
          url: ENDPOINT.adminResource,
          authorization: 'Bearer access:tok-1',
          variables: { id: 'note-1', body: 'Rewritten' }
        })
      })

      it('asks for something to be written, and sends nothing', async () => {
        const { stub } = await open(withNotes(note(1)))

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        fill('Note', ' ')
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))

        expect(await item(0).findByText('Write something first.')).toBeInTheDocument()
        expect(callsOf(stub.calls, 'UpdateClientNote')).toHaveLength(0)
      })

      it.each([
        ['a body the service refused', 'BAD_USER_INPUT', NOTE_REFUSED],
        ['a note that is gone', 'NOT_FOUND', NOTE_GONE],
        ['any other refusal', 'INTERNAL', NOTE_SAVE_UNAVAILABLE]
      ])('says its own sentence for %s, under that note, and keeps the form open', async (_label, code, sentence) => {
        await open({ ...withNotes(note(2), note(1)), UpdateClientNote: refusedWithCode(code, 'a message of the service') })

        fireEvent.click(item(1).getByRole('button', { name: EDIT }))
        fireEvent.click(item(1).getByRole('button', { name: 'Save note' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
        expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
        expect(item(1).getByLabelText('Note')).toHaveValue('Note 1')
      })

      it('forgets the sentence of a refusal when the admin cancels', async () => {
        await open({ ...withNotes(note(1)), UpdateClientNote: refusedWithCode('INTERNAL', 'x') })

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))
        await screen.findByRole('alert')
        fireEvent.click(item(0).getByRole('button', { name: 'Cancel editing note' }))

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('forgets the sentence of a refusal when the next try works', async () => {
        await open({
          Client: [clientReply({ notes: [note(1)] }), clientReply({ notes: [note(1, { body: 'Rewritten' })] })],
          UpdateClientNote: [refusedWithCode('INTERNAL', 'x'), { data: { updateClientNote: { id: 'note-1' } } }]
        })

        fireEvent.click(item(0).getByRole('button', { name: EDIT }))
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))
        await screen.findByRole('alert')
        fireEvent.click(item(0).getByRole('button', { name: 'Save note' }))

        await screen.findByText('Rewritten')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    describe('deleting one', () => {
      const item = (index: number) =>
        within(within(screen.getByRole('list', { name: 'Client notes' })).getAllByRole('listitem')[index] as HTMLElement)

      it('asks first, and sends nothing when the admin cancels', async () => {
        const { stub } = await open({ Client: clientReply({ notes: [note(1)] }) })

        fireEvent.click(item(0).getByRole('button', { name: DELETE }))
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this note?' })
        expect(dialog).toHaveTextContent('The note will be deleted. This cannot be undone.')
        await cancelDeletion(dialog, 'Delete note')
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
      })

      it('deletes on confirmation and shows the notes that are left', async () => {
        const { stub } = await open({
          Client: [clientReply({ notes: [note(2), note(1)] }), clientReply({ notes: [note(1)] })],
          DeleteClientNote: { data: { deleteClientNote: true } }
        })

        fireEvent.click(item(0).getByRole('button', { name: DELETE }))
        await confirm('Delete this note?')

        await waitFor(() => {
          expect(screen.queryByText('Note 2')).not.toBeInTheDocument()
        })
        expect(screen.getByText('Note 1')).toBeInTheDocument()
        await waitFor(() => {
          expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Notes' }))
        })
        expect(stub.calls.map((call) => call.operationName)).toEqual(['Client', 'DeleteClientNote', 'Client'])
        expect(stub.calls[1]).toMatchObject({
          url: ENDPOINT.adminResource,
          authorization: 'Bearer access:tok-1',
          variables: { id: 'note-2' }
        })
      })

      it('says there are none left when the last one goes', async () => {
        await open({
          Client: [clientReply({ notes: [note(1)] }), clientReply()],
          DeleteClientNote: { data: { deleteClientNote: true } }
        })

        fireEvent.click(item(0).getByRole('button', { name: DELETE }))
        await confirm('Delete this note?')

        expect(await screen.findByText('No notes yet.')).toBeInTheDocument()
      })

      it.each([
        ['a note that is gone', refusedWithCode('NOT_FOUND', 'x'), NOTE_GONE],
        ['any other refusal', refusedWithCode('INTERNAL', 'x'), NOTE_DELETE_UNAVAILABLE],
        ['an answer that is not true', { data: { deleteClientNote: false } }, NOTE_DELETE_UNAVAILABLE]
      ])('says its own sentence for %s, under that note, and reads nothing again', async (_label, reply, sentence) => {
        const { stub } = await open({ Client: clientReply({ notes: [note(2), note(1)] }), DeleteClientNote: reply })

        fireEvent.click(item(1).getByRole('button', { name: DELETE }))
        await confirm('Delete this note?')

        expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
        expect(callsOf(stub.calls, 'Client')).toHaveLength(1)
      })
    })
  })

  it('waits for the second reading of the client before it shows the change', async () => {
    const { stub } = await open({
      Client: [clientReply(), clientReply({ archivedAt: ARCHIVED_AT })],
      ArchiveClient: { data: { archiveClient: { id: 'cli-1', archivedAt: ARCHIVED_AT } } }
    })

    press('Archive client')
    await waitForCalls(stub.calls, 'Client', 2)

    expect(await screen.findByText('Archived on 30/11/2026.')).toBeInTheDocument()
  })
})

describe('a note refused after the page was left', () => {
  it('is said in a toast', async () => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const { stub, router } = await open({
      AddClientNote: { ...refusedWithCode('INTERNAL', 'a message of the service'), gate },
      Me: { pending: true }
    })
    fill('New note', 'Called back')
    press('Save new note')
    await waitForCalls(stub.calls, 'AddClientNote', 1)
    await act(() => router.navigate({ to: '/settings' }))

    release()

    expect(await screen.findByText(`Earlier action not done. ${NOTE_SAVE_UNAVAILABLE}`)).toBeInTheDocument()
  })
})
