import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import type { ClientFieldName } from '@/clients/fields'
import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import { SDI_CODE_WARNING, TAX_CODE_WARNING, VAT_NUMBER_WARNING } from '@/clients/italian'
import { CLIENT_GONE, CLIENT_LOAD_UNAVAILABLE, CLIENT_REFUSED, CLIENT_SAVE_UNAVAILABLE } from '@/clients/messages'

import { clientReply, clientsPage, EMPTY_FIELDS, FULL_FIELDS } from '../helpers/clients'
import { fill, press } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'

const LABELS = Object.fromEntries(
  CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.name, field.label]))
) as Record<ClientFieldName, string>

const NAMES = Object.keys(LABELS) as ClientFieldName[]

/** What a person types: the same client as `FULL_FIELDS`, but not in the form the service keeps it. */
const TYPED: Record<ClientFieldName, string> = {
  ...FULL_FIELDS,
  legalName: '  Acme S.r.l.  ',
  email: 'Info@Acme.Example.test',
  pec: ' acme@pec.example.test ',
  countryCode: 'it',
  billingCountryCode: ' it',
  iban: 'it60 x054 2811 1010 0000 0123 456',
  city: ' Roma '
}

const fillAll = (values: Record<ClientFieldName, string>) => {
  for (const name of NAMES) fill(LABELS[name], values[name])
}

const created = { data: { createClient: { id: 'cli-9' } } }
const updated = { data: { updateClient: { id: 'cli-1' } } }

describe('the new client page', () => {
  it('shows the empty form in four groups, inside the shell, and asks the service for nothing', async () => {
    const stub = stubGraphQL({})
    const { container } = await renderRoute('/clients/new')

    expect(screen.getByRole('heading', { level: 1, name: 'New client' })).toBeInTheDocument()
    expect(screen.getAllByRole('group').map((group) => group.querySelector('legend')?.textContent)).toEqual([
      'Identity',
      'Address',
      'Contacts',
      'Billing'
    ])
    for (const name of NAMES) expect(screen.getByLabelText(LABELS[name])).toHaveValue('')
    expect(screen.getAllByRole('textbox')).toHaveLength(23)
    expect(screen.getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Cancel client form' })).toHaveAttribute('href', '/clients')
    expect(stub.calls).toEqual([])
    expect(container).toMatchSnapshot()
    // The page is for typing: the first field has the focus.
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0])
    expectSaveButton(screen.getByRole('button', { name: 'Save new client' }), 'Save new client')
    expectFormCross(screen.getByRole('link', { name: 'Cancel client form' }), 'Cancel client form')
  })

  it('puts each field in its group, with the Italian terms in the hints', async () => {
    stubGraphQL({})
    await renderRoute('/clients/new')

    const group = (name: string) => within(screen.getByRole('group', { name }))
    expect(group('Identity').getByLabelText('Tax code')).toHaveAccessibleDescription('Tax code (codice fiscale).')
    expect(group('Identity').getByLabelText('VAT number')).toHaveAccessibleDescription(
      'VAT number (partita IVA). Leave it empty for a foreign client.'
    )
    expect(group('Contacts').getByLabelText('Certified email (PEC)')).toHaveAccessibleDescription(
      'Italian certified email (PEC).'
    )
    expect(group('Billing').getByLabelText('SDI code')).toHaveAccessibleDescription(
      'SDI code (e-invoicing): the Italian recipient code.'
    )
    expect(group('Billing').getByLabelText('IBAN')).toHaveAccessibleDescription('Spaces are ignored.')
    expect(group('Address').getByLabelText('Country code')).toHaveAccessibleDescription('Two letters (ISO 3166-1), such as IT.')
    expect(group('Address').getByLabelText('City')).not.toHaveAccessibleDescription()
  })

  it('turns off the browser autofill, and picks the right keyboard for emails and phones', async () => {
    stubGraphQL({})
    await renderRoute('/clients/new')

    for (const name of NAMES) expect(screen.getByLabelText(LABELS[name])).toHaveAttribute('autocomplete', 'off')
    for (const name of ['email', 'pec', 'contactEmail', 'billingEmail'] as const) {
      expect(screen.getByLabelText(LABELS[name])).toHaveAttribute('type', 'email')
    }
    for (const name of ['phone', 'contactPhone'] as const)
      expect(screen.getByLabelText(LABELS[name])).toHaveAttribute('type', 'tel')
    expect(screen.getByLabelText('City')).toHaveAttribute('type', 'text')
  })

  describe('before anything is sent', () => {
    it('asks for the legal name, and sends nothing', async () => {
      const stub = stubGraphQL({})
      await renderRoute('/clients/new')

      press('Save new client')

      expect(await screen.findByText('Enter the legal name.')).toBeInTheDocument()
      expect(screen.getByLabelText('Legal name')).toBeInvalid()
      expect(stub.calls).toEqual([])
    })

    it('says what is wrong beside each field that is wrong, and sends nothing', async () => {
      const stub = stubGraphQL({})
      await renderRoute('/clients/new')

      fill('Email', 'not an email')
      fill('Country code', 'ITA')
      fill('Billing country code', '1')
      fill('IBAN', 'IT61X0542811101000000123456')
      fill('City', 'c'.repeat(101))
      press('Save new client')

      await waitFor(() => {
        expect(screen.getAllByRole('alert')).toHaveLength(6)
      })
      const alertOf = (label: string) => screen.getByLabelText(label).getAttribute('aria-describedby')
      const describedBy = (label: string) => document.getElementById(alertOf(label) as string)?.textContent
      expect(describedBy('Legal name')).toBe('Enter the legal name.')
      expect(describedBy('Email')).toBe('Enter a valid email address.')
      expect(describedBy('Country code')).toBe('Enter a two-letter country code, such as IT.')
      expect(describedBy('Billing country code')).toBe('Enter a two-letter country code, such as IT.')
      expect(describedBy('IBAN')).toBe('Enter a valid IBAN.')
      expect(describedBy('City')).toBe('Use at most 100 characters.')
      expect(stub.calls).toEqual([])
    })
  })

  describe('saving', () => {
    it('sends every field as the service keeps it, then opens the client that was created', async () => {
      const stub = stubGraphQL({ CreateClient: created, Client: { pending: true } })
      const { router } = await renderRoute('/clients/new')

      fillAll(TYPED)
      press('Save new client')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/clients/cli-9')
      })
      expect(stub.calls[0]).toMatchObject({
        operationName: 'CreateClient',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(stub.calls[0]?.variables).toStrictEqual({
        input: {
          ...FULL_FIELDS,
          legalName: 'Acme S.r.l.',
          email: 'info@acme.example.test',
          pec: 'acme@pec.example.test',
          countryCode: 'IT',
          billingCountryCode: 'IT',
          iban: 'IT60X0542811101000000123456',
          city: 'Roma'
        }
      })
    })

    it('sends a null for every field left blank, so that only the legal name is required', async () => {
      const stub = stubGraphQL({ CreateClient: created, Client: { pending: true } })
      const { router } = await renderRoute('/clients/new')

      fill('Legal name', 'Acme')
      press('Save new client')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/clients/cli-9')
      })
      expect(stub.calls[0]?.variables).toStrictEqual({ input: { ...EMPTY_FIELDS, legalName: 'Acme' } })
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      stubGraphQL({ CreateClient: { ...created, gate }, Client: { pending: true } })
      const { router } = await renderRoute('/clients/new')

      fill('Legal name', 'Acme')
      press('Save new client')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save new client' }))
      })
      release()
      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/clients/cli-9')
      })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', CLIENT_REFUSED],
      ['a client that is gone', 'NOT_FOUND', CLIENT_GONE],
      ['any other refusal', 'INTERNAL', CLIENT_SAVE_UNAVAILABLE],
      ['a conflict', 'CONFLICT', CLIENT_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the form with what was typed', async (_label, code, sentence) => {
      stubGraphQL({ CreateClient: refusedWithCode(code, 'a message of the service') })
      const { router } = await renderRoute('/clients/new')

      fill('Legal name', 'Acme')
      fill('City', 'Roma')
      press('Save new client')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/clients/new')
      expect(screen.getByLabelText('City')).toHaveValue('Roma')
      expectSaveOn(screen.getByRole('button', { name: 'Save new client' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      stubGraphQL({ CreateClient: { networkError: 'offline' } })
      await renderRoute('/clients/new')

      fill('Legal name', 'Acme')
      press('Save new client')

      expect(await screen.findByRole('alert')).toHaveTextContent(CLIENT_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      stubGraphQL({ CreateClient: [refusedWithCode('INTERNAL', 'x'), created], Client: { pending: true } })
      const { router } = await renderRoute('/clients/new')

      fill('Legal name', 'Acme')
      press('Save new client')
      await screen.findByRole('alert')
      press('Save new client')

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/clients/cli-9')
      })
    })
  })
})

describe('the edit client page', () => {
  it('reads the client named in the address and fills every field of the form with it', async () => {
    const stub = stubGraphQL({ Client: clientReply() })
    const { container } = await renderRoute('/clients/cli-1/edit')

    expect(await screen.findByLabelText('Legal name')).toHaveValue('Acme S.r.l.')
    expect(screen.getByRole('heading', { level: 1, name: 'Edit client' })).toBeInTheDocument()
    for (const name of NAMES) expect(screen.getByLabelText(LABELS[name])).toHaveValue(FULL_FIELDS[name])
    expect(screen.getByRole('button', { name: 'Save client' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel client form' })).toHaveAttribute('href', '/clients/cli-1')
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Client',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'cli-1' }
    })
    expect(container).toMatchSnapshot()
    expectSaveButton(screen.getByRole('button', { name: 'Save client' }), 'Save client')
    expectFormCross(screen.getByRole('link', { name: 'Cancel client form' }), 'Cancel client form')
  })

  it('shows an empty field for each value the client does not have', async () => {
    stubGraphQL({ Client: clientReply({ ...EMPTY_FIELDS, legalName: 'Acme S.r.l.' }) })
    await renderRoute('/clients/cli-1/edit')

    await screen.findByLabelText('Legal name')
    for (const name of NAMES) expect(screen.getByLabelText(LABELS[name])).toHaveValue(name === 'legalName' ? 'Acme S.r.l.' : '')
  })

  it('says it is loading until the client is read', async () => {
    stubGraphQL({ Client: { pending: true } })
    await renderRoute('/clients/cli-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the client…')
    expect(screen.queryByLabelText('Legal name')).not.toBeInTheDocument()
  })

  it.each([
    ['a client that is gone', 'NOT_FOUND', CLIENT_GONE],
    ['any other refusal', 'INTERNAL', CLIENT_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({ Client: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/clients/cli-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Legal name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the client…')).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const stub = stubGraphQL({ Client: clientReply(), Clients: clientsPage([]) })
    const { router } = await renderRoute('/clients/cli-1/edit')
    await screen.findByLabelText('Legal name')

    fireEvent.click(screen.getByRole('link', { name: 'Clients' }))
    await screen.findByRole('table', { name: 'Clients' })
    await router.navigate({ to: '/clients/$id/edit', params: { id: 'cli-1' } })
    await screen.findByLabelText('Legal name')

    expect(stub.calls.filter((call) => call.operationName === 'Client')).toHaveLength(2)
  })

  it('sends every field, the ones that changed and the ones that did not, and opens the client again', async () => {
    const stub = stubGraphQL({ Client: clientReply(), UpdateClient: updated })
    const { router } = await renderRoute('/clients/cli-1/edit')
    await screen.findByLabelText('Legal name')

    fill('Legal name', 'Acme Group S.r.l.')
    fill('IBAN', 'it60 x054 2811 1010 0000 0123 456')
    press('Save client')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/clients/cli-1')
    })
    const update = stub.calls.find((call) => call.operationName === 'UpdateClient')
    expect(update).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(update?.variables).toStrictEqual({ id: 'cli-1', input: { ...FULL_FIELDS, legalName: 'Acme Group S.r.l.' } })
  })

  it('clears a field with a null when it is emptied', async () => {
    const stub = stubGraphQL({ Client: clientReply(), UpdateClient: updated })
    const { router } = await renderRoute('/clients/cli-1/edit')
    await screen.findByLabelText('Legal name')

    for (const name of NAMES.filter((field) => field !== 'legalName')) fill(LABELS[name], '')
    press('Save client')

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/clients/cli-1')
    })
    const update = stub.calls.find((call) => call.operationName === 'UpdateClient')
    expect(update?.variables).toStrictEqual({ id: 'cli-1', input: { ...EMPTY_FIELDS, legalName: 'Acme S.r.l.' } })
  })

  it('does not let the legal name be emptied', async () => {
    const stub = stubGraphQL({ Client: clientReply(), UpdateClient: updated })
    await renderRoute('/clients/cli-1/edit')
    await screen.findByLabelText('Legal name')

    fill('Legal name', '  ')
    press('Save client')

    expect(await screen.findByText('Enter the legal name.')).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['Client'])
  })

  it.each([
    ['a field the service refused', 'BAD_USER_INPUT', CLIENT_REFUSED],
    ['a client that was deleted meanwhile', 'NOT_FOUND', CLIENT_GONE],
    ['any other refusal', 'INTERNAL', CLIENT_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
    stubGraphQL({ Client: clientReply(), UpdateClient: refusedWithCode(code, 'a message of the service') })
    const { router } = await renderRoute('/clients/cli-1/edit')
    await screen.findByLabelText('Legal name')

    press('Save client')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/clients/cli-1/edit')
    expect(screen.getByLabelText('Legal name')).toHaveValue('Acme S.r.l.')
  })
})

describe('the Italian codes of the client form', () => {
  const warned = () => screen.queryAllByRole('status').filter((status) => status.textContent !== '')

  it('are warned about under each field, only while the country is Italy, and saved as typed', async () => {
    const stub = stubGraphQL({ CreateClient: created, Client: { pending: true } })
    await renderRoute('/clients/new')
    fill(LABELS.legalName, 'Example S.r.l.')
    fill(LABELS.vatNumber, '12345678901')
    fill(LABELS.taxCode, 'nope')
    fill(LABELS.sdiCode, 'AB')

    expect(screen.queryByText(VAT_NUMBER_WARNING)).not.toBeInTheDocument()

    fill(LABELS.countryCode, 'it')

    for (const [name, sentence] of [
      ['vatNumber', VAT_NUMBER_WARNING],
      ['taxCode', TAX_CODE_WARNING],
      ['sdiCode', SDI_CODE_WARNING]
    ] as const) {
      const input = screen.getByLabelText(LABELS[name])
      expect(input).toHaveAccessibleDescription(expect.stringContaining(sentence))
      expect(input).toHaveAttribute('aria-invalid', 'false')
    }
    expect(warned().map((status) => status.textContent)).toStrictEqual([VAT_NUMBER_WARNING, TAX_CODE_WARNING, SDI_CODE_WARNING])

    fill(LABELS.vatNumber, '12345678903')
    expect(screen.queryByText(VAT_NUMBER_WARNING)).not.toBeInTheDocument()

    press('Save new client')

    await waitFor(() => {
      expect(stub.calls.some((call) => call.operationName === 'CreateClient')).toBe(true)
    })
    expect(stub.calls.find((call) => call.operationName === 'CreateClient')?.variables).toMatchObject({
      input: { countryCode: 'IT', vatNumber: '12345678903', taxCode: 'nope', sdiCode: 'AB' }
    })
  })
})
