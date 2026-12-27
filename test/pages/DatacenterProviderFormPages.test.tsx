import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import {
  PROVIDER_GONE,
  PROVIDER_LOAD_UNAVAILABLE,
  PROVIDER_NAME_TAKEN,
  PROVIDER_REFUSED,
  PROVIDER_SAVE_UNAVAILABLE
} from '@/datacenters/providerMessages'

import { datacenterProviderDetail, datacenterProvidersPage } from '../helpers/datacenters'
import { stubImage, stubPendingImages } from '../helpers/files'
import { fill, press, tick } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { ICON_DATA_URL } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'
import { findErrorToast } from '../helpers/toasts'

const LIST = '/settings/datacenter-providers'
const NEW = `${LIST}/new`
const EDIT = `${LIST}/prov-1/edit`
const FAKE = 'FAKE-not-a-real-password'

const created = { data: { createDatacenterProvider: { id: 'prov-9' } } }
const updated = { data: { updateDatacenterProvider: { id: 'prov-1' } } }
const list = { DatacenterProviders: datacenterProvidersPage([]) }
const saveNew = () => {
  press('Save new datacenter provider')
}
const save = () => {
  press('Save datacenter provider')
}

describe('the new datacenter provider page', () => {
  it('shows the empty form, with the focus on the name, and asks the service for nothing', async () => {
    const stub = stubGraphQL({})
    await renderRoute(NEW)

    expect(screen.getByRole('heading', { level: 1, name: 'New datacenter provider' })).toBeInTheDocument()
    for (const label of ['Name', 'Website', 'Username', 'Password']) expect(screen.getByLabelText(label)).toHaveValue('')
    expect(document.activeElement).toBe(screen.getByLabelText('Name'))
    expect(screen.getByRole('link', { name: 'Cancel datacenter provider form' })).toHaveAttribute('href', LIST)
    expectFormCross(screen.getByRole('link', { name: 'Cancel datacenter provider form' }), 'Cancel datacenter provider form')
    expectSaveButton(screen.getByRole('button', { name: 'Save new datacenter provider' }), 'Save new datacenter provider')
    expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Optional. It is stored encrypted and can be revealed later.'
    )
    expect(stub.calls).toEqual([])
  })

  it.each([
    ['a name that is too long', 'Name', 'x'.repeat(101), 'The name is at most 100 characters.'],
    [
      'a website that is not http',
      'Website',
      'ftp://provider.example',
      'Enter an address that starts with http:// or https://.'
    ],
    ['a website that is too long', 'Website', `https://${'x'.repeat(2048)}`, 'The address is at most 2048 characters.'],
    ['a username that is too long', 'Username', 'x'.repeat(129), 'Use at most 128 characters.'],
    ['a password that is too long', 'Password', 'x'.repeat(65_537), 'The password is at most 64 KB.']
  ])('refuses %s before anything is sent', async (_what, label, value, sentence) => {
    const stub = stubGraphQL({})
    await renderRoute(NEW)

    fill('Name', 'OVH')
    fill(label, value)
    saveNew()

    expect(await screen.findByText(sentence)).toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })

  it('asks for the name alone', async () => {
    const stub = stubGraphQL({ CreateDatacenterProvider: created, ...list })
    const { router } = await renderRoute(NEW)

    saveNew()
    expect(await screen.findByText('Enter the provider name.')).toBeInTheDocument()

    fill('Name', ' OVH ')
    saveNew()

    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    expect(router.state.location.pathname).toBe(LIST)
    expect(stub.calls[0]).toMatchObject({ operationName: 'CreateDatacenterProvider', url: ENDPOINT.adminResource })
    expect(stub.calls[0]?.variables).toStrictEqual({ input: { name: 'OVH', websiteUrl: null, username: null, color: null } })
  })

  it('sends the website and the username trimmed, and the password as typed', async () => {
    const stub = stubGraphQL({ CreateDatacenterProvider: created, ...list })
    await renderRoute(NEW)

    fill('Name', 'OVH')
    fill('Website', ' https://ovh.example ')
    fill('Username', ' ada ')
    fill('Password', ` ${FAKE} `)
    saveNew()

    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    expect(stub.calls[0]?.variables).toStrictEqual({
      input: { name: 'OVH', websiteUrl: 'https://ovh.example', username: 'ada', password: ` ${FAKE} `, color: null }
    })
  })

  it.each([
    ['BAD_USER_INPUT', PROVIDER_REFUSED],
    ['CONFLICT', PROVIDER_NAME_TAKEN],
    ['NOT_FOUND', PROVIDER_GONE],
    ['INTERNAL', PROVIDER_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, stays on the form and empties the password', async (code, sentence) => {
    stubGraphQL({ CreateDatacenterProvider: refusedWithCode(code, 'a message of the service') })
    const { router } = await renderRoute(NEW)

    fill('Name', 'OVH')
    fill('Password', FAKE)
    saveNew()

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe(NEW)
    expect(screen.getByLabelText('Name')).toHaveValue('OVH')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })
})

describe('the edit datacenter provider page', () => {
  it('fills the form with the saved provider, and never with a password', async () => {
    const stub = stubGraphQL({ DatacenterProvider: datacenterProviderDetail(1) })
    await renderRoute(EDIT)

    expect(await screen.findByLabelText('Name')).toHaveValue('Provider 1')
    expect(screen.getByLabelText('Website')).toHaveValue('https://provider-1.example')
    expect(screen.getByLabelText('Username')).toHaveValue('user-1')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Remove password' })).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'A password is stored. Leave this empty to keep it, or type a new one.'
    )
    expect(stub.calls[0]).toMatchObject({ operationName: 'DatacenterProvider', variables: { id: 'prov-1' } })
  })

  it('starts with empty fields where there is no website or username', async () => {
    stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1, { websiteUrl: null, username: null, secretId: null })
    })
    await renderRoute(EDIT)

    expect(await screen.findByLabelText('Website')).toHaveValue('')
    expect(screen.getByLabelText('Username')).toHaveValue('')
    expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Password of Provider 1' })).not.toBeInTheDocument()
  })

  it('reveals the stored password without saving, and leaves the field empty', async () => {
    const stub = stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1),
      RevealSecret: { data: { revealSecret: FAKE } }
    })
    await renderRoute(EDIT)
    await screen.findByLabelText('Name')

    press('Show password of Provider 1')

    expect(await screen.findByText(FAKE)).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterProvider', 'RevealSecret'])
    expect(stub.calls[1]).toMatchObject({ variables: { id: 'secret-1' } })
  })

  it('leaves the stored password alone when none is typed', async () => {
    const stub = stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1),
      UpdateDatacenterProvider: updated,
      ...list
    })
    const { router } = await renderRoute(EDIT)
    await screen.findByLabelText('Name')

    fill('Username', '')
    save()

    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    expect(router.state.location.pathname).toBe(LIST)
    const [update] = stub.calls.filter((call) => call.operationName === 'UpdateDatacenterProvider')
    expect(update?.variables).toStrictEqual({
      id: 'prov-1',
      input: { name: 'Provider 1', websiteUrl: 'https://provider-1.example', username: null, color: null }
    })
  })

  it('removes the stored password when asked to', async () => {
    const stub = stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1),
      UpdateDatacenterProvider: updated,
      ...list
    })
    await renderRoute(EDIT)
    await screen.findByLabelText('Name')

    press('Remove password')
    save()

    await waitFor(() => {
      expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDatacenterProvider')
    })
    const [update] = stub.calls.filter((call) => call.operationName === 'UpdateDatacenterProvider')
    expect(update?.variables['input']).toMatchObject({ password: null })
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const stub = stubGraphQL({ DatacenterProvider: datacenterProviderDetail(1), ...list })
    const { router } = await renderRoute(EDIT)
    await screen.findByLabelText('Name')

    fireEvent.click(screen.getByRole('link', { name: 'Cancel datacenter provider form' }))
    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    await router.navigate({ to: '/settings/datacenter-providers/$id/edit', params: { id: 'prov-1' } })
    await screen.findByLabelText('Name')

    await waitFor(() => {
      expect(stub.calls.filter((call) => call.operationName === 'DatacenterProvider')).toHaveLength(2)
    })
  })

  it('says it is loading until the provider is read', async () => {
    stubGraphQL({ DatacenterProvider: { pending: true } })
    await renderRoute(EDIT)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenter provider…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['NOT_FOUND', PROVIDER_GONE],
    ['INTERNAL', PROVIDER_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (code, sentence) => {
    stubGraphQL({ DatacenterProvider: refusedWithCode(code, 'a message of the service') })
    await renderRoute(EDIT)

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it('says so when the save is refused', async () => {
    stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1),
      UpdateDatacenterProvider: refusedWithCode('CONFLICT', 'x')
    })
    await renderRoute(EDIT)
    await screen.findByLabelText('Name')

    save()

    await findErrorToast(PROVIDER_NAME_TAKEN)
    expect(screen.getByLabelText('Name')).toBeInvalid()
  })
})

describe('the logo and the color of a datacenter provider', () => {
  /** Three bytes, `AQID` in base64: what the service is sent for a file of `[1, 2, 3]`. */
  const logoFile = () => new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' })
  const choose = (file: File) => {
    fireEvent.change(screen.getByLabelText('Logo'), { target: { files: [file] } })
  }
  const sent = (calls: readonly { operationName: string; variables: Record<string, unknown> }[], operation: string) =>
    calls.filter((call) => call.operationName === operation).map((call) => call.variables['input'])

  // jsdom decodes no image: the file chosen here is a square one.
  beforeEach(() => {
    stubImage(8, 8)
  })

  it('sends the chosen logo and color', async () => {
    const stub = stubGraphQL({ CreateDatacenterProvider: created, ...list })
    await renderRoute(NEW)

    expect(screen.queryByLabelText('Map color')).not.toBeInTheDocument()
    fill('Name', 'OVH')
    choose(logoFile())
    await screen.findByRole('img', { name: 'Logo preview' })
    tick('Own color on the map')
    expect(screen.getByLabelText('Map color')).toHaveValue('#2563eb')
    fill('Map color', '#ff8800')
    saveNew()

    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    expect(sent(stub.calls, 'CreateDatacenterProvider')).toEqual([
      { name: 'OVH', websiteUrl: null, username: null, color: '#ff8800', logo: { mime: 'image/png', base64: 'AQID' } }
    ])
  })

  it('keeps the color box and the hex code in step, and refuses a code that is no color', async () => {
    const stub = stubGraphQL({ CreateDatacenterProvider: created, ...list })
    await renderRoute(NEW)
    fill('Name', 'OVH')
    tick('Own color on the map')
    const box = () => screen.getByLabelText('Map color')
    const code = () => screen.getByLabelText('Hex code')
    expect(code()).toHaveValue('#2563eb')
    expect(code()).toHaveAttribute('spellcheck', 'false')

    fill('Map color', '#00ff00')
    expect(code()).toHaveValue('#00ff00')
    fill('Hex code', 'nope')
    expect(box()).toHaveValue('#2563eb')
    saveNew()
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a hex color, such as #2563eb.')
    expect(stub.calls).toEqual([])

    fill('Map color', '#112233')
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
    fill('Hex code', 'FF8800')
    expect(box()).toHaveValue('#ff8800')
    saveNew()

    await screen.findByRole('heading', { level: 1, name: 'Datacenter providers' })
    expect(sent(stub.calls, 'CreateDatacenterProvider')).toEqual([
      { name: 'OVH', websiteUrl: null, username: null, color: '#ff8800' }
    ])
  })

  it('cannot be saved until the chosen logo is ready', async () => {
    const stub = stubGraphQL({ CreateDatacenterProvider: created, ...list })
    const pending = stubPendingImages()
    await renderRoute(NEW)
    fill('Name', 'OVH')
    const button = () => screen.getByRole('button', { name: 'Save new datacenter provider' })
    expectSaveOn(button())

    choose(logoFile())

    expectSaveOff(button())
    saveNew()
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)))
    expect(stub.calls).toEqual([])

    pending[0]?.finish()
    await waitFor(() => {
      expectSaveOn(button())
    })
  })

  it('says a file that is not a picture is no logo', async () => {
    stubGraphQL({})
    await renderRoute(NEW)

    choose(new File(['x'], 'logo.gif', { type: 'image/gif' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The logo must be a PNG, JPEG, WebP or SVG image.')
  })

  it('shows the saved logo and color, and removes each when asked', async () => {
    const stub = stubGraphQL({
      DatacenterProvider: datacenterProviderDetail(1, { logoDataUrl: ICON_DATA_URL, color: '#ff8800' }),
      UpdateDatacenterProvider: updated,
      ...list
    })
    await renderRoute(EDIT)

    expect(await screen.findByRole('img', { name: 'Logo preview' })).toHaveAttribute('src', ICON_DATA_URL)
    expect(screen.getByLabelText('Own color on the map')).toBeChecked()
    expect(screen.getByLabelText('Map color')).toHaveValue('#ff8800')

    press('Remove logo')
    expect(screen.getByRole('status')).toHaveTextContent('The logo will be removed when you save.')
    tick('Own color on the map')
    save()

    await waitFor(() => {
      expect(sent(stub.calls, 'UpdateDatacenterProvider')).toEqual([
        {
          name: 'Provider 1',
          websiteUrl: 'https://provider-1.example',
          username: 'user-1',
          color: null,
          logo: null
        }
      ])
    })
  })
})
