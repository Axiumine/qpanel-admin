import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { NOTE_BODY_MAX } from '@/clients/schemas'
import { SEARCH_UNAVAILABLE } from '@/components/ui/SearchPicker'
import { DOMAIN_EXISTS, DOMAIN_GONE, DOMAIN_LOAD_UNAVAILABLE, DOMAIN_REFUSED, DOMAIN_SAVE_UNAVAILABLE } from '@/domains/messages'

import { clientOptions, domainReply, PICKERS, registrarOptions } from '../helpers/domains'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { findErrorToast } from '../helpers/toasts'

const created = { data: { createDomain: { id: 'dom-9' } } }
const updated = { data: { updateDomain: { id: 'dom-1' } } }

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const optionTexts = (label: string) =>
  Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((option) => option.textContent)

/** The entries the picker of `label` is showing. */
const listed = (label: string) =>
  within(screen.getByRole('listbox', { name: `Matches for ${label}` }))
    .queryAllByRole('option')
    .map((option) => option.textContent)

const open = (label: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: label }))
}

/** Opens a picker and chooses the entry of this name, as a person does with the pointer. */
const pick = async (label: string, name: string) => {
  open(label)
  fireEvent.click(await screen.findByRole('option', { name }))
}

/** The new-domain page, with the pickers' answers in and the form drawn. */
const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ ...PICKERS, ...replies })
  const rendered = await renderRoute('/domains/new')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

/** Fills the form of a new domain with values a person would type. */
const fillNew = async () => {
  fill('Name', '  Müller.de  ')
  await pick('Registrar', 'Registrar 2')
  await pick('Client', 'Gamma S.r.l.')
  fill('Expires on', '2027-03-15')
  fill('Price (EUR)', '1,234.5')
  choose('Invoiced', 'QUARTERLY')
  fill('Days to pay', '45')
  tick('Renews automatically')
  fill('Notes', '  Renew with the hosting.  ')
}

describe('the new domain page', () => {
  it('shows the form with the service defaults, inside the shell, and asks the service for nothing', async () => {
    const { stub, container } = await openNew()

    expect(screen.getByRole('heading', { level: 1, name: 'New domain' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Domains' })).toHaveClass('font-semibold')
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Registrar')).toHaveValue('')
    expect(screen.getByLabelText('Client')).toHaveValue('')
    expect(screen.getByLabelText('Expires on')).toHaveValue('')
    expect(screen.getByLabelText('Price (EUR)')).toHaveValue('')
    expect(screen.getByLabelText('Invoiced')).toHaveValue('ANNUAL')
    expect(screen.getByLabelText('Days to pay')).toHaveValue('30')
    expect(screen.getByLabelText('Renews automatically')).not.toBeChecked()
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Cancel domain form' })).toHaveAttribute('href', '/domains')
    expect(stub.calls).toEqual([])
    expect(container).toMatchSnapshot()
    // The page is for typing: the first field has the focus.
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0])
    expectSaveButton(screen.getByRole('button', { name: 'Save new domain' }), 'Save new domain')
    expectFormCross(screen.getByRole('link', { name: 'Cancel domain form' }), 'Cancel domain form')
  })

  it('asks for the registrars and the clients that are not archived only when a picker is opened', async () => {
    const { stub } = await openNew()

    open('Registrar')
    await screen.findByRole('option', { name: 'Registrar 1' })

    expect(listed('Registrar')).toEqual(['Registrar 1', 'Registrar 2', 'Registrar 3'])
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'RegistrarOptions',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1'
    })
    expect(stub.calls[0]?.variables).toStrictEqual({})

    fireEvent.blur(screen.getByRole('combobox', { name: 'Registrar' }))
    open('Client')
    await screen.findByRole('option', { name: 'Acme S.r.l.' })

    expect(listed('Client')).toEqual(['Acme S.r.l.', 'Beta S.p.A.', 'Gamma S.r.l.'])
    expect(stub.calls[1]).toMatchObject({ operationName: 'ClientOptions', url: ENDPOINT.adminResource })
    expect(stub.calls[1]?.variables).toStrictEqual({ includeArchived: false })
    expect(optionTexts('Invoiced')).toEqual(['Monthly', 'Quarterly', 'Every six months', 'Annual', 'One-off'])
  })

  it.each([
    ['Registrar', 'RegistrarOptions', registrarOptions(['Registrar 7']), 'Registrar 7', { search: 'sev' }],
    ['Client', 'ClientOptions', clientOptions(['Acme S.r.l.']), 'Acme S.r.l.', { includeArchived: false, search: 'sev' }]
  ])(
    'searches the %s list for what is typed, and offers nothing of the answer before it',
    async (label, operation, first, name, variables) => {
      const { stub } = await openNew({ [operation]: [first, { pending: true }] })

      open(label)
      await screen.findByRole('option', { name })
      fill(label, '  sev ')

      await waitFor(() => {
        expect(stub.calls).toHaveLength(2)
      })
      expect(stub.calls[1]?.variables).toStrictEqual(variables)
      expect(listed(label)).toEqual([])
      expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain('Searching…')
    }
  )

  it('says, in a picker, that it lists only the first of many', async () => {
    await openNew({ ClientOptions: clientOptions(['Acme S.r.l.'], 150) })

    open('Client')

    expect(await screen.findByText('Only the first 1 of 150 are listed: type more to narrow them.')).toBeInTheDocument()
  })

  it.each([
    ['Registrar', 'RegistrarOptions'],
    ['Client', 'ClientOptions']
  ])('says its own sentence in the %s picker when the list cannot be read, and keeps the form', async (label, operation) => {
    await openNew({ [operation]: refusedWithCode('INTERNAL', 'a message of the service') })

    open(label)

    expect(await screen.findByRole('alert')).toHaveTextContent(SEARCH_UNAVAILABLE)
    expect(listed(label)).toEqual([])
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
  })

  it('says what each field wants', async () => {
    await openNew()

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      'Such as example.com, or müller.de: it is saved in its xn-- form.'
    )
    expect(screen.getByLabelText('Price (EUR)')).toHaveAccessibleDescription('The amount of each invoice, in euro: 12.50.')
    expect(screen.getByLabelText('Days to pay')).toHaveAccessibleDescription('0 to 365 days from the invoice.')
  })

  describe('before anything is sent', () => {
    it('says what is missing beside each field, and sends nothing', async () => {
      const { stub } = await openNew()

      press('Save new domain')

      await waitFor(() => {
        expect(screen.getAllByRole('alert')).toHaveLength(5)
      })
      const described = (label: string) =>
        document.getElementById(screen.getByLabelText(label).getAttribute('aria-describedby') as string)?.textContent
      expect(described('Name')).toBe('Enter the domain name.')
      expect(described('Registrar')).toBe('Choose the registrar.')
      expect(described('Client')).toBe('Choose the client.')
      expect(described('Expires on')).toBe('Enter the expiry date.')
      expect(described('Price (EUR)')).toBe('Enter the price in euro, such as 12.50.')
      expect(stub.calls).toEqual([])
    })

    it('puts the focus on the first field that is missing, a picker too', async () => {
      await openNew()

      press('Save new domain')
      await waitFor(() => {
        expect(screen.getByLabelText('Name')).toHaveFocus()
      })

      fill('Name', 'example.com')
      press('Save new domain')
      await waitFor(() => {
        expect(screen.getByLabelText('Registrar')).toHaveFocus()
      })

      await pick('Registrar', 'Registrar 1')
      press('Save new domain')
      await waitFor(() => {
        expect(screen.getByLabelText('Client')).toHaveFocus()
      })
    })

    // The order of `register` in the form, which `BillingFields` leaves to it, is the order the focus follows.
    it('puts the focus on the price before the notes under it', async () => {
      await openNew()
      fill('Name', 'example.com')
      await pick('Registrar', 'Registrar 1')
      await pick('Client', 'Gamma S.r.l.')
      fill('Expires on', '2027-01-31')
      fill('Notes', 'a'.repeat(NOTE_BODY_MAX + 1))

      press('Save new domain')

      await waitFor(() => {
        expect(screen.getAllByRole('alert')).toHaveLength(2)
      })
      expect(screen.getByLabelText('Price (EUR)')).toHaveFocus()
    })

    it('shows the registrar and the client that are chosen', async () => {
      await openNew()

      await pick('Registrar', 'Registrar 2')
      await pick('Client', 'Gamma S.r.l.')

      expect(screen.getByLabelText('Registrar')).toHaveValue('Registrar 2')
      expect(screen.getByLabelText('Client')).toHaveValue('Gamma S.r.l.')
    })

    it('says what is wrong with a value that is typed, and sends nothing', async () => {
      const { stub } = await openNew()

      fill('Name', 'not a domain')
      await pick('Registrar', 'Registrar 1')
      await pick('Client', 'Acme S.r.l.')
      fill('Expires on', '2027-03-15')
      fill('Price (EUR)', '12.505')
      fill('Days to pay', '400')
      fill('Notes', 'n'.repeat(10_001))
      press('Save new domain')

      await waitFor(() => {
        expect(screen.getAllByRole('alert')).toHaveLength(4)
      })
      const described = (label: string) =>
        document.getElementById(screen.getByLabelText(label).getAttribute('aria-describedby') as string)?.textContent
      expect(described('Name')).toBe('Enter a domain name such as example.com or müller.de.')
      expect(described('Price (EUR)')).toBe('Enter the price in euro, such as 12.50.')
      expect(described('Days to pay')).toBe('Enter a whole number of days, 0 to 365.')
      expect(described('Notes')).toBe('Use at most 10000 characters.')
      expect(stub.calls.map((call) => call.operationName)).not.toContain('CreateDomain')
    })
  })

  it('reads a date the browser cannot make sense of as no date', async () => {
    await openNew()

    fill('Expires on', '2026-02-30')
    press('Save new domain')

    expect(await screen.findByText('Enter the expiry date.')).toBeInTheDocument()
  })

  describe('saving', () => {
    it('sends the name in its A-label form, the price in cents and every other field, then opens the domain', async () => {
      const { stub, router } = await openNew({ CreateDomain: created, Domain: { pending: true } })

      await fillNew()
      press('Save new domain')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/domains/dom-9')
      })
      const create = stub.calls.find((call) => call.operationName === 'CreateDomain')
      expect(create).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
      expect(create?.variables).toStrictEqual({
        input: {
          name: 'xn--mller-kva.de',
          idRegistrar: 'reg-2',
          idClient: 'cli-3',
          expiresOn: '2027-03-15',
          priceCents: 123_450,
          invoiceFrequency: 'QUARTERLY',
          paymentTermsDays: 45,
          autoRenew: true,
          notes: 'Renew with the hosting.'
        }
      })
    })

    it('sends the defaults for what was left alone, and a null for notes', async () => {
      const { stub, router } = await openNew({ CreateDomain: created, Domain: { pending: true } })

      fill('Name', 'example.com')
      await pick('Registrar', 'Registrar 1')
      await pick('Client', 'Acme S.r.l.')
      fill('Expires on', '2027-03-15')
      fill('Price (EUR)', '0')
      press('Save new domain')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/domains/dom-9')
      })
      expect(stub.calls.find((call) => call.operationName === 'CreateDomain')?.variables).toStrictEqual({
        input: {
          name: 'example.com',
          idRegistrar: 'reg-1',
          idClient: 'cli-1',
          expiresOn: '2027-03-15',
          priceCents: 0,
          invoiceFrequency: 'ANNUAL',
          paymentTermsDays: 30,
          autoRenew: false,
          notes: null
        }
      })
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      const { router } = await openNew({ CreateDomain: { ...created, gate }, Domain: { pending: true } })

      await fillNew()
      press('Save new domain')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save new domain' }))
      })
      release()
      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/domains/dom-9')
      })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', DOMAIN_REFUSED],
      ['a name another domain has', 'CONFLICT', DOMAIN_EXISTS],
      ['a row that is gone', 'NOT_FOUND', DOMAIN_GONE],
      ['any other refusal', 'INTERNAL', DOMAIN_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the form with what was typed', async (_label, code, sentence) => {
      const { router } = await openNew({ CreateDomain: refusedWithCode(code, 'a message of the service') })

      await fillNew()
      press('Save new domain')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/domains/new')
      expect(screen.getByLabelText('Name')).toHaveValue('  Müller.de  ')
      expect(screen.getByLabelText('Client')).toHaveValue('Gamma S.r.l.')
      expectSaveOn(screen.getByRole('button', { name: 'Save new domain' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await openNew({ CreateDomain: { networkError: 'offline' } })

      await fillNew()
      press('Save new domain')

      expect(await screen.findByRole('alert')).toHaveTextContent(DOMAIN_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      const { router } = await openNew({ CreateDomain: [refusedWithCode('CONFLICT', 'x'), created], Domain: { pending: true } })

      await fillNew()
      press('Save new domain')
      await screen.findAllByRole('alert')
      press('Save new domain')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/domains/dom-9')
      })
    })
  })
})

/** The edit page of `dom-1`, with the domain and the pickers in and the form drawn. */
const openEdit = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Domain: domainReply(), ...PICKERS, ...replies })
  const rendered = await renderRoute('/domains/dom-1/edit')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

describe('the edit domain page', () => {
  it('reads the domain named in the address and fills every field of the form with it', async () => {
    const { stub, container } = await openEdit()

    expect(screen.getByRole('heading', { level: 1, name: 'Edit domain' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('müller.de')
    expect(screen.getByLabelText('Registrar')).toHaveValue('Registrar 1')
    expect(screen.getByLabelText('Client')).toHaveValue('Acme S.r.l.')
    expect(screen.getByLabelText('Expires on')).toHaveValue('2027-03-15')
    expect(screen.getByLabelText('Price (EUR)')).toHaveValue('120.00')
    expect(screen.getByLabelText('Invoiced')).toHaveValue('ANNUAL')
    expect(screen.getByLabelText('Days to pay')).toHaveValue('30')
    expect(screen.getByLabelText('Renews automatically')).toBeChecked()
    expect(screen.getByLabelText('Notes')).toHaveValue('Renew with the hosting.')
    expect(screen.getByRole('button', { name: 'Save domain' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel domain form' })).toHaveAttribute('href', '/domains/dom-1')
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Domain',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'dom-1' }
    })
    expect(container).toMatchSnapshot()
    expectSaveButton(screen.getByRole('button', { name: 'Save domain' }), 'Save domain')
    expectFormCross(screen.getByRole('link', { name: 'Cancel domain form' }), 'Cancel domain form')
  })

  it('shows an empty field for notes the domain does not have, and a price of nothing', async () => {
    await openEdit({
      Domain: domainReply({ notes: null, priceCents: 0, paymentTermsDays: 0, autoRenew: false, invoiceFrequency: 'ONE_OFF' })
    })

    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByLabelText('Price (EUR)')).toHaveValue('0.00')
    expect(screen.getByLabelText('Days to pay')).toHaveValue('0')
    expect(screen.getByLabelText('Renews automatically')).not.toBeChecked()
    expect(screen.getByLabelText('Invoiced')).toHaveValue('ONE_OFF')
  })

  it('shows the registrar and the client the domain has though no list was read: an archived client, say', async () => {
    const { stub } = await openEdit({
      Domain: domainReply({
        idRegistrar: 'reg-9',
        registrarName: 'Registrar 9',
        idClient: 'cli-9',
        clientName: 'Archived S.r.l.'
      }),
      UpdateDomain: updated
    })

    expect(screen.getByLabelText('Registrar')).toHaveValue('Registrar 9')
    expect(screen.getByLabelText('Client')).toHaveValue('Archived S.r.l.')

    press('Save domain')

    await waitFor(() => {
      expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDomain')
    })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDomain')?.variables).toMatchObject({
      input: { idRegistrar: 'reg-9', idClient: 'cli-9' }
    })
    expect(stub.calls.map((call) => call.operationName)).not.toContain('RegistrarOptions')
    expect(stub.calls.map((call) => call.operationName)).not.toContain('ClientOptions')
  })

  it('says it is loading until the domain is read', async () => {
    stubGraphQL({ Domain: { pending: true }, ...PICKERS })
    await renderRoute('/domains/dom-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the domain…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['a domain that is gone', 'NOT_FOUND', DOMAIN_GONE],
    ['any other refusal', 'INTERNAL', DOMAIN_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({ Domain: refusedWithCode(code, 'a message of the service'), ...PICKERS })
    await renderRoute('/domains/dom-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the domain…')).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const { stub, router } = await openEdit({ Domains: { data: { domains: { total: 0, items: [] } } } })

    fireEvent.click(screen.getByRole('link', { name: 'Domains' }))
    await screen.findByRole('table', { name: 'Domains' })
    await router.navigate({ to: '/domains/$id/edit', params: { id: 'dom-1' } })
    await screen.findByLabelText('Name')

    expect(stub.calls.filter((call) => call.operationName === 'Domain')).toHaveLength(2)
  })

  // A renewal: only the date changes, on a domain whose readable name the form's own rule refuses.
  it('saves a domain whose readable name has a middle dot, without the name being typed again', async () => {
    const { stub } = await openEdit({
      Domain: domainReply({ name: 'xn--parallel-koa.cat', unicodeName: 'paral·lel.cat' }),
      UpdateDomain: updated
    })
    expect(screen.getByLabelText('Name')).toHaveValue('xn--parallel-koa.cat')

    fill('Expires on', '2028-03-15')
    press('Save domain')

    await waitFor(() => {
      expect(stub.calls.filter((call) => call.operationName === 'UpdateDomain')).toHaveLength(1)
    })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDomain')?.variables).toMatchObject({
      input: { name: 'xn--parallel-koa.cat', expiresOn: '2028-03-15' }
    })
  })

  it('sends every field, the ones that changed and the ones that did not, and opens the domain again', async () => {
    const { stub, router } = await openEdit({ UpdateDomain: updated })

    fill('Name', 'Example.com')
    await pick('Registrar', 'Registrar 2')
    fill('Price (EUR)', '99.9')
    press('Save domain')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/domains/dom-1')
    })
    const update = stub.calls.find((call) => call.operationName === 'UpdateDomain')
    expect(update).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(update?.variables).toStrictEqual({
      id: 'dom-1',
      input: {
        name: 'example.com',
        idRegistrar: 'reg-2',
        idClient: 'cli-1',
        expiresOn: '2027-03-15',
        priceCents: 9990,
        invoiceFrequency: 'ANNUAL',
        paymentTermsDays: 30,
        autoRenew: true,
        notes: 'Renew with the hosting.'
      }
    })
  })

  it('sends the name of an IDN domain as it is saved, whether the admin touched it or not', async () => {
    const { stub } = await openEdit({ UpdateDomain: updated })

    press('Save domain')

    await waitFor(() => {
      expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDomain')
    })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDomain')?.variables).toMatchObject({
      input: { name: 'xn--mller-kva.de' }
    })
  })

  it('clears the notes with a null when they are emptied, and stops the renewal when it is unticked', async () => {
    const { stub } = await openEdit({ UpdateDomain: updated })

    fill('Notes', '   ')
    tick('Renews automatically')
    press('Save domain')

    await waitFor(() => {
      expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDomain')
    })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDomain')?.variables).toMatchObject({
      input: { notes: null, autoRenew: false }
    })
  })

  it('does not let the name be emptied', async () => {
    const { stub } = await openEdit({ UpdateDomain: updated })

    fill('Name', ' ')
    press('Save domain')

    expect(await screen.findByText('Enter the domain name.')).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).not.toContain('UpdateDomain')
  })

  it.each([
    ['a field the service refused', 'BAD_USER_INPUT', DOMAIN_REFUSED],
    ['a name another domain has', 'CONFLICT', DOMAIN_EXISTS],
    ['a domain that was deleted meanwhile', 'NOT_FOUND', DOMAIN_GONE],
    ['any other refusal', 'INTERNAL', DOMAIN_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
    const { router } = await openEdit({ UpdateDomain: refusedWithCode(code, 'a message of the service') })

    press('Save domain')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/domains/dom-1/edit')
    expect(screen.getByLabelText('Name')).toHaveValue('müller.de')
  })
})
