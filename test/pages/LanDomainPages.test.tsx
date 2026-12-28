import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconTrash } from '@/components/ui/icons'
import { DOMAIN_EXISTS, DOMAIN_REFUSED } from '@/domains/messages'

import { domainsPage, lanReply, PICKERS, serviceRow, subdomainRow } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { serverOptions } from '../helpers/servers'
import { findErrorToast } from '../helpers/toasts'

const created = { data: { createLanDomain: { id: 'lan-9' } } }
const updated = { data: { updateLanDomain: { id: 'dom-1' } } }

/** Opens the client picker and chooses the entry of this name. */
const pickClient = async (name: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: 'Client' }))
  fireEvent.click(await screen.findByRole('option', { name }))
}

const variablesOf = (calls: readonly { operationName: string; variables: unknown }[], name: string) =>
  calls.find((call) => call.operationName === name)?.variables

const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ ...PICKERS, ...replies })
  const rendered = await renderRoute('/domains/lan/new')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

const openEdit = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Domain: lanReply(), ...PICKERS, ...replies })
  const rendered = await renderRoute('/domains/dom-1/edit')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

const openPage = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Domain: lanReply(), ServerOptions: serverOptions(), ...replies })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'app.example.lan' })

  return { stub, ...rendered }
}

const lines = () =>
  within(screen.getByRole('region', { name: 'Details' }))
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent])

describe('the new LAN website page', () => {
  it('asks for a name, a client if there is one, and notes, and nothing that is billed', async () => {
    const { stub } = await openNew()

    expect(screen.getByRole('heading', { level: 1, name: 'New LAN website' })).toHaveClass('text-2xl', 'font-semibold')
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass('flex', 'flex-col', 'gap-6')
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('A name on your own network, such as app.example.lan.')
    expect(screen.getByLabelText('Client')).toHaveValue('No client')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    for (const label of ['Registrar', 'Expires on', 'Price (EUR)', 'Invoiced', 'Days to pay', 'Renews automatically']) {
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: 'Cancel LAN website form' })).toHaveAttribute('href', '/domains')
    expect(screen.getByRole('button', { name: 'Save new LAN website' })).toBeInTheDocument()
    expect(document.activeElement).toBe(screen.getByLabelText('Name'))
    expect(stub.calls).toEqual([])
  })

  it('saves a website of no client with its name alone, and opens its page', async () => {
    const { stub, router } = await openNew({ CreateLanDomain: created, Domain: lanReply({ id: 'lan-9' }) })

    fill('Name', '  App.Example.LAN ')
    press('Save new LAN website')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/domains/lan-9')
    })
    expect(variablesOf(stub.calls, 'CreateLanDomain')).toEqual({
      input: { name: 'app.example.lan', idClient: null, notes: null }
    })
    expect(stub.calls.find((call) => call.operationName === 'CreateLanDomain')).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1'
    })
  })

  it('saves the client that is chosen, one that is not archived, and the notes', async () => {
    const { stub } = await openNew({ CreateLanDomain: created, Domain: lanReply() })

    fill('Name', 'app.example.lan')
    await pickClient('Beta S.p.A.')
    expect(screen.getByLabelText('Client')).toHaveValue('Beta S.p.A.')
    fill('Notes', '  On the office server. ')
    press('Save new LAN website')

    await waitFor(() => {
      expect(variablesOf(stub.calls, 'CreateLanDomain')).toEqual({
        input: { name: 'app.example.lan', idClient: 'cli-2', notes: 'On the office server.' }
      })
    })
    expect(variablesOf(stub.calls, 'ClientOptions')).toEqual({ includeArchived: false })
  })

  it('saves no client once "No client" is chosen again', async () => {
    const { stub } = await openNew({ CreateLanDomain: created, Domain: lanReply() })

    fill('Name', 'app.example.lan')
    await pickClient('Acme S.r.l.')
    await pickClient('No client')
    expect(screen.getByLabelText('Client')).toHaveValue('No client')
    press('Save new LAN website')

    await waitFor(() => {
      expect(variablesOf(stub.calls, 'CreateLanDomain')).toMatchObject({ input: { idClient: null } })
    })
  })

  it.each([
    ['', 'Enter the name.'],
    ['localhost', 'Enter a name such as app.example.lan.']
  ])('refuses the name «%s» beside the field, and sends nothing', async (name, sentence) => {
    const { stub } = await openNew()

    fill('Name', name)
    press('Save new LAN website')

    expect(await screen.findByText(sentence)).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(stub.calls).toEqual([])
  })

  it('says on the name that it is taken', async () => {
    const { router } = await openNew({ CreateLanDomain: refusedWithCode('CONFLICT', 'x') })

    fill('Name', 'app.example.lan')
    press('Save new LAN website')

    await findErrorToast(DOMAIN_EXISTS)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(expect.stringContaining(DOMAIN_EXISTS))
    expect(router.state.location.pathname).toBe('/domains/lan/new')
  })

  it('says any other refusal in a toast', async () => {
    await openNew({ CreateLanDomain: refusedWithCode('BAD_USER_INPUT', 'x') })

    fill('Name', 'app.example.lan')
    press('Save new LAN website')

    expect(await screen.findByRole('alert')).toHaveTextContent(DOMAIN_REFUSED)
  })
})

describe('the edit page of a LAN website', () => {
  it('shows the form of a website, filled with what is saved', async () => {
    await openEdit({ Domain: lanReply({ idClient: 'cli-9', clientName: 'Archived S.r.l.', notes: 'Old box.' }) })

    expect(screen.getByRole('heading', { level: 1, name: 'Edit LAN website' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('app.example.lan')
    expect(screen.getByLabelText('Client')).toHaveValue('Archived S.r.l.')
    expect(screen.getByLabelText('Notes')).toHaveValue('Old box.')
    expect(screen.queryByLabelText('Registrar')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel LAN website form' })).toHaveAttribute('href', '/domains/dom-1')
    expect(screen.getByRole('button', { name: 'Save LAN website' })).toBeInTheDocument()
  })

  it('shows "No client" and empty notes for a website with neither', async () => {
    await openEdit()

    expect(screen.getByLabelText('Client')).toHaveValue('No client')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it.each([
    ['its client', { idClient: 'cli-9', clientName: 'Archived S.r.l.' }, 'cli-9'],
    ['no client', {}, null]
  ])('saves it with %s kept, and goes back to its page', async (_label, held, idClient) => {
    const { stub, router } = await openEdit({ Domain: lanReply(held), UpdateLanDomain: updated })

    press('Save LAN website')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/domains/dom-1')
    })
    expect(variablesOf(stub.calls, 'UpdateLanDomain')).toEqual({
      id: 'dom-1',
      input: { name: 'app.example.lan', idClient, notes: null }
    })
  })

  it('stays on the form when the save is refused', async () => {
    const { router } = await openEdit({ UpdateLanDomain: refusedWithCode('BAD_USER_INPUT', 'x') })

    press('Save LAN website')

    expect(await screen.findByRole('alert')).toHaveTextContent(DOMAIN_REFUSED)
    expect(router.state.location.pathname).toBe('/domains/dom-1/edit')
  })
})

describe('the page of a LAN website', () => {
  it('says what it is, its client and its notes, and nothing of a registrar, an expiry or a price', async () => {
    await openPage()

    expect(screen.getByText('LAN website')).toBeInTheDocument()
    expect(lines()).toEqual([
      ['Client', '—'],
      ['Notes', '—']
    ])
    expectIconButton(screen.getByRole('link', { name: 'Edit LAN website' }), 'Edit LAN website', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete LAN website' }), 'Delete LAN website', IconTrash)
  })

  it('links its client, and shows its notes', async () => {
    await openPage({ Domain: lanReply({ idClient: 'cli-1', clientName: 'Acme S.r.l.', notes: 'Old box.' }) })

    expect(lines()).toEqual([
      ['Client', 'Acme S.r.l.'],
      ['Notes', 'Old box.']
    ])
    expect(screen.getByRole('link', { name: 'Acme S.r.l.' })).toHaveAttribute('href', '/clients/cli-1')
    expect(screen.getByRole('link', { name: 'Acme S.r.l.' })).toHaveClass('text-brand', 'underline')
  })

  it('asks before a delete in the words of a website, then goes back to the list', async () => {
    const { stub, router } = await openPage({
      DeleteDomain: { data: { deleteDomain: true } },
      Domains: domainsPage([]),
      ...PICKERS
    })

    press('Delete LAN website')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this LAN website?' })
    expect(dialog).toHaveTextContent(
      'Deleting this LAN website also deletes its subdomains and services. This cannot be undone.'
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete LAN website' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/domains')
    })
    expect(variablesOf(stub.calls, 'DeleteDomain')).toEqual({ id: 'dom-1' })
  })

  describe('its tree', () => {
    const tree = lanReply({ subdomains: [subdomainRow(1, [serviceRow('sub-1', 1, { name: 'web' })])] })

    it.each([
      ['a new service', 'Add service to label1.müller.de'],
      ['a service being edited', 'Edit service web']
    ])('offers no invoicing for %s', async (_label, button) => {
      await openPage({ Domain: tree })

      press(button)

      expect(screen.getByLabelText('Port')).toBeInTheDocument()
      expect(screen.queryByLabelText('Billed on its own')).not.toBeInTheDocument()
    })

    it('offers no invoicing for a service of a new subdomain', async () => {
      await openPage({ Domain: tree })

      press('Add subdomain')
      press('Add a service')

      expect(screen.getByLabelText('Port')).toBeInTheDocument()
      expect(screen.queryByLabelText('Billed on its own')).not.toBeInTheDocument()
    })
  })
})
