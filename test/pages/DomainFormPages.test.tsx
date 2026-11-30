import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconSave, IconX } from '@/components/ui/icons'
import {
  DOMAIN_EXISTS,
  DOMAIN_GONE,
  DOMAIN_LOAD_UNAVAILABLE,
  DOMAIN_REFUSED,
  DOMAIN_SAVE_UNAVAILABLE,
  OPTIONS_UNAVAILABLE
} from '@/domains/messages'

import { clientOptions, domainReply, PICKERS, registrarOptions } from '../helpers/domains'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'

const created = { data: { createDomain: { id: 'dom-9' } } }
const updated = { data: { updateDomain: { id: 'dom-1' } } }

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const optionTexts = (label: string) =>
  Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((option) => option.textContent)

/** The new-domain page, with the pickers' answers in and the form drawn. */
const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ ...PICKERS, ...replies })
  const rendered = await renderRoute('/domains/new')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

/** Fills the form of a new domain with values a person would type. */
const fillNew = () => {
  fill('Name', '  Müller.de  ')
  choose('Registrar', 'reg-2')
  choose('Client', 'cli-3')
  fill('Expires on', '2027-03-15')
  fill('Price (EUR)', '1,234.5')
  choose('Invoiced', 'QUARTERLY')
  fill('Days to pay', '45')
  tick('Renews automatically')
  fill('Notes', '  Renew with the hosting.  ')
}

describe('the new domain page', () => {
  it('shows the form with the service defaults, inside the shell, once the pickers are in', async () => {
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
    expect(stub.calls.map((call) => call.operationName).sort()).toEqual(['ClientOptions', 'RegistrarOptions'])
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('button', { name: 'Create domain' }), 'Create domain', IconSave, 'primary')
    expectIconButton(screen.getByRole('link', { name: 'Cancel domain form' }), 'Cancel domain form', IconX)
  })

  it('reads the registrars and the clients that are not archived', async () => {
    const { stub } = await openNew()

    expect(stub.calls.find((call) => call.operationName === 'ClientOptions')).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { includeArchived: false }
    })
    expect(stub.calls.find((call) => call.operationName === 'RegistrarOptions')).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1'
    })
    expect(optionTexts('Registrar')).toEqual(['Choose a registrar', 'Registrar 1', 'Registrar 2', 'Registrar 3'])
    expect(optionTexts('Client')).toEqual(['Choose a client', 'Acme S.r.l.', 'Beta S.p.A.', 'Gamma S.r.l.'])
    expect(optionTexts('Invoiced')).toEqual(['Monthly', 'Quarterly', 'Every six months', 'Annual', 'One-off'])
  })

  it('says, under a picker, that it lists only the first of many', async () => {
    await openNew({ RegistrarOptions: registrarOptions(['Registrar 1'], 1), ClientOptions: clientOptions(['Acme S.r.l.'], 150) })

    expect(screen.getByLabelText('Client')).toHaveAccessibleDescription('Only the first 1 of 150 are listed.')
    expect(screen.getByLabelText('Registrar')).not.toHaveAccessibleDescription()
  })

  it('says what each field wants', async () => {
    await openNew()

    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      'Such as example.com, or müller.de: it is saved in its xn-- form.'
    )
    expect(screen.getByLabelText('Price (EUR)')).toHaveAccessibleDescription('The amount of each invoice, in euro: 12.50.')
    expect(screen.getByLabelText('Days to pay')).toHaveAccessibleDescription('0 to 365 days from the invoice.')
  })

  it.each([
    ['the clients', { RegistrarOptions: PICKERS.RegistrarOptions, ClientOptions: { pending: true } }],
    ['the registrars', { RegistrarOptions: { pending: true }, ClientOptions: PICKERS.ClientOptions }]
  ])('says it is loading, and shows no form, until %s are in too', async (_label, replies) => {
    stubGraphQL(replies)
    await renderRoute('/domains/new')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the registrars and the clients…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    [
      'the registrars',
      { RegistrarOptions: refusedWithCode('INTERNAL', 'a message of the service'), ClientOptions: PICKERS.ClientOptions }
    ],
    [
      'the clients',
      { RegistrarOptions: PICKERS.RegistrarOptions, ClientOptions: refusedWithCode('INTERNAL', 'a message of the service') }
    ]
  ])('says a fixed sentence, and shows no form, when %s cannot be read', async (_label, replies) => {
    stubGraphQL(replies)
    await renderRoute('/domains/new')

    expect(await screen.findByRole('alert')).toHaveTextContent(OPTIONS_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the registrars and the clients…')).not.toBeInTheDocument()
  })

  describe('before anything is sent', () => {
    it('says what is missing beside each field, and sends nothing', async () => {
      const { stub } = await openNew()

      press('Create domain')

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
      expect(stub.calls.map((call) => call.operationName).sort()).toEqual(['ClientOptions', 'RegistrarOptions'])
    })

    it('says what is wrong with a value that is typed, and sends nothing', async () => {
      const { stub } = await openNew()

      fill('Name', 'not a domain')
      choose('Registrar', 'reg-1')
      choose('Client', 'cli-1')
      fill('Expires on', '2027-03-15')
      fill('Price (EUR)', '12.505')
      fill('Days to pay', '400')
      fill('Notes', 'n'.repeat(10_001))
      press('Create domain')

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
    press('Create domain')

    expect(await screen.findByText('Enter the expiry date.')).toBeInTheDocument()
  })

  describe('saving', () => {
    it('sends the name in its A-label form, the price in cents and every other field, then opens the domain', async () => {
      const { stub, router } = await openNew({ CreateDomain: created, Domain: { pending: true } })

      fillNew()
      press('Create domain')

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
      choose('Registrar', 'reg-1')
      choose('Client', 'cli-1')
      fill('Expires on', '2027-03-15')
      fill('Price (EUR)', '0')
      press('Create domain')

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

      fillNew()
      press('Create domain')

      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Create domain' }))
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

      fillNew()
      press('Create domain')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/domains/new')
      expect(screen.getByLabelText('Name')).toHaveValue('  Müller.de  ')
      expect(screen.getByLabelText('Client')).toHaveValue('cli-3')
      expectOn(screen.getByRole('button', { name: 'Create domain' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await openNew({ CreateDomain: { networkError: 'offline' } })

      fillNew()
      press('Create domain')

      expect(await screen.findByRole('alert')).toHaveTextContent(DOMAIN_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      const { router } = await openNew({ CreateDomain: [refusedWithCode('CONFLICT', 'x'), created], Domain: { pending: true } })

      fillNew()
      press('Create domain')
      await screen.findByRole('alert')
      press('Create domain')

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
    expect(screen.getByLabelText('Registrar')).toHaveValue('reg-1')
    expect(screen.getByLabelText('Client')).toHaveValue('cli-1')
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
    expectIconButton(screen.getByRole('button', { name: 'Save domain' }), 'Save domain', IconSave, 'primary')
    expectIconButton(screen.getByRole('link', { name: 'Cancel domain form' }), 'Cancel domain form', IconX)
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

  it('offers the registrar and the client the domain has even when the pickers do not list them: an archived client, a name past the first page', async () => {
    await openEdit({
      Domain: domainReply({
        idRegistrar: 'reg-9',
        registrarName: 'Registrar 9',
        idClient: 'cli-9',
        clientName: 'Archived S.r.l.'
      })
    })

    expect(optionTexts('Registrar')).toEqual(['Choose a registrar', 'Registrar 9', 'Registrar 1', 'Registrar 2', 'Registrar 3'])
    expect(optionTexts('Client')).toEqual(['Choose a client', 'Archived S.r.l.', 'Acme S.r.l.', 'Beta S.p.A.', 'Gamma S.r.l.'])
    expect(screen.getByLabelText('Registrar')).toHaveValue('reg-9')
    expect(screen.getByLabelText('Client')).toHaveValue('cli-9')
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

  it('says a fixed sentence, and shows no form, when the pickers cannot be read', async () => {
    stubGraphQL({
      Domain: domainReply(),
      RegistrarOptions: refusedWithCode('INTERNAL', 'x'),
      ClientOptions: PICKERS.ClientOptions
    })
    await renderRoute('/domains/dom-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(OPTIONS_UNAVAILABLE)
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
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
    choose('Registrar', 'reg-2')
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

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/domains/dom-1/edit')
    expect(screen.getByLabelText('Name')).toHaveValue('müller.de')
  })
})
