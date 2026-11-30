import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconSave, IconX } from '@/components/ui/icons'
import {
  DATACENTER_GONE,
  DATACENTER_LOAD_UNAVAILABLE,
  DATACENTER_NAME_TAKEN,
  DATACENTER_REFUSED,
  DATACENTER_SAVE_UNAVAILABLE
} from '@/datacenters/messages'

import { datacenterDetail, datacentersPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'

const created = { data: { createDatacenter: { id: 'dc-9' } } }
const updated = { data: { updateDatacenter: { id: 'dc-1' } } }

describe('the new datacenter page', () => {
  it('shows the empty form, inside the shell, and asks the service for nothing', async () => {
    const stub = stubGraphQL({})
    await renderRoute('/datacenters/new')

    expect(screen.getByRole('heading', { level: 1, name: 'New datacenter' })).toBeInTheDocument()
    for (const label of ['Name', 'Provider', 'Region', 'Notes']) expect(screen.getByLabelText(label)).toHaveValue('')
    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
    expect(screen.getByRole('link', { name: 'Cancel datacenter form' })).toHaveAttribute('href', '/datacenters')
    expectOn(screen.getByRole('button', { name: 'Create datacenter' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(stub.calls).toEqual([])
    expectIconButton(screen.getByRole('button', { name: 'Create datacenter' }), 'Create datacenter', IconSave, 'primary')
    expectIconButton(screen.getByRole('link', { name: 'Cancel datacenter form' }), 'Cancel datacenter form', IconX)
  })

  describe('before anything is sent', () => {
    it('asks for the name, and sends nothing', async () => {
      const stub = stubGraphQL({})
      await renderRoute('/datacenters/new')

      press('Create datacenter')

      expect(await screen.findByText('Enter the datacenter name.')).toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toBeInvalid()
      expect(stub.calls).toEqual([])
    })

    it.each([
      ['Name', 100, 'The name is at most 100 characters.'],
      ['Provider', 100, 'Use at most 100 characters.'],
      ['Region', 100, 'Use at most 100 characters.'],
      ['Notes', 10_000, 'Use at most 10000 characters.']
    ])('holds %s to %i characters, and accepts exactly that many', async (label, max, sentence) => {
      const stub = stubGraphQL({ CreateDatacenter: created, Datacenters: datacentersPage([]) })
      await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      fill(label, 'x'.repeat(max + 1))
      press('Create datacenter')
      expect(await screen.findByText(sentence)).toBeInTheDocument()
      expect(stub.calls).toEqual([])

      fill(label, 'x'.repeat(max))
      press('Create datacenter')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDatacenter')
      })
    })
  })

  describe('saving', () => {
    it('sends every field trimmed, then shows the list', async () => {
      const stub = stubGraphQL({ CreateDatacenter: created, Datacenters: datacentersPage([]) })
      const { router } = await renderRoute('/datacenters/new')

      fill('Name', '  Hetzner FSN1  ')
      fill('Provider', ' Hetzner ')
      fill('Region', ' fsn1 ')
      fill('Notes', ' rack 3 ')
      press('Create datacenter')

      await screen.findByRole('table', { name: 'Datacenters' })
      expect(router.state.location.pathname).toBe('/datacenters')
      expect(stub.calls[0]).toMatchObject({
        operationName: 'CreateDatacenter',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1'
      })
      expect(stub.calls[0]?.variables).toStrictEqual({
        input: { name: 'Hetzner FSN1', provider: 'Hetzner', region: 'fsn1', notes: 'rack 3' }
      })
    })

    it('says "none" with a null for each field left blank', async () => {
      const stub = stubGraphQL({ CreateDatacenter: created, Datacenters: datacentersPage([]) })
      await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      press('Create datacenter')

      await screen.findByRole('table', { name: 'Datacenters' })
      expect(stub.calls[0]?.variables).toStrictEqual({ input: { name: 'Home', provider: null, region: null, notes: null } })
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      stubGraphQL({ CreateDatacenter: { ...created, gate }, Datacenters: datacentersPage([]) })
      await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      press('Create datacenter')

      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Create datacenter' }))
      })
      release()
      await screen.findByRole('table', { name: 'Datacenters' })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', DATACENTER_REFUSED],
      ['a name that is taken', 'CONFLICT', DATACENTER_NAME_TAKEN],
      ['a datacenter that is gone', 'NOT_FOUND', DATACENTER_GONE],
      ['any other refusal', 'INTERNAL', DATACENTER_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
      stubGraphQL({ CreateDatacenter: refusedWithCode(code, 'a message of the service') })
      const { router } = await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      press('Create datacenter')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/datacenters/new')
      expect(screen.getByLabelText('Name')).toHaveValue('Home')
      expectOn(screen.getByRole('button', { name: 'Create datacenter' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      stubGraphQL({ CreateDatacenter: { networkError: 'offline' } })
      await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      press('Create datacenter')

      expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTER_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      stubGraphQL({ CreateDatacenter: [refusedWithCode('CONFLICT', 'x'), created], Datacenters: datacentersPage([]) })
      await renderRoute('/datacenters/new')

      fill('Name', 'Home')
      press('Create datacenter')
      await screen.findByRole('alert')
      press('Create datacenter')

      await screen.findByRole('table', { name: 'Datacenters' })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})

describe('the edit datacenter page', () => {
  it('reads the datacenter named in the address and fills the form with it', async () => {
    const stub = stubGraphQL({ Servers: serversPage([]), Datacenter: datacenterDetail(1) })
    await renderRoute('/datacenters/dc-1/edit')

    expect(await screen.findByLabelText('Name')).toHaveValue('Datacenter 1')
    expect(screen.getByRole('heading', { level: 1, name: 'Edit datacenter' })).toBeInTheDocument()
    expect(screen.getByLabelText('Provider')).toHaveValue('Provider 1')
    expect(screen.getByLabelText('Region')).toHaveValue('region-1')
    expect(screen.getByLabelText('Notes')).toHaveValue('Notes 1')
    expect(screen.getByRole('button', { name: 'Save datacenter' })).toBeInTheDocument()
    expectIconButton(screen.getByRole('button', { name: 'Save datacenter' }), 'Save datacenter', IconSave, 'primary')
    expectIconButton(screen.getByRole('link', { name: 'Cancel datacenter form' }), 'Cancel datacenter form', IconX)
    await screen.findByRole('table', { name: 'Servers' })
    expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenter', 'Servers'])
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Datacenter',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'dc-1' }
    })
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const stub = stubGraphQL({ Servers: serversPage([]), Datacenter: datacenterDetail(1), Datacenters: datacentersPage([]) })
    const { router } = await renderRoute('/datacenters/dc-1/edit')
    await screen.findByLabelText('Name')

    fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
    await screen.findByRole('table', { name: 'Datacenters' })
    await router.navigate({ to: '/datacenters/$id/edit', params: { id: 'dc-1' } })
    await screen.findByLabelText('Name')

    expect(stub.calls.filter((call) => call.operationName === 'Datacenter')).toHaveLength(2)
  })

  it('starts with empty fields where the datacenter has no provider, region or notes', async () => {
    stubGraphQL({ Servers: serversPage([]), Datacenter: datacenterDetail(1, { provider: null, region: null, notes: null }) })
    await renderRoute('/datacenters/dc-1/edit')

    expect(await screen.findByLabelText('Provider')).toHaveValue('')
    expect(screen.getByLabelText('Region')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it('says it is loading until the datacenter is read', async () => {
    stubGraphQL({ Servers: serversPage([]), Datacenter: { pending: true } })
    await renderRoute('/datacenters/dc-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenter…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['a datacenter that is gone', 'NOT_FOUND', DATACENTER_GONE],
    ['any other refusal', 'INTERNAL', DATACENTER_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({ Servers: serversPage([]), Datacenter: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/datacenters/dc-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenter…')).not.toBeInTheDocument()
  })

  it('sends every field of the form with the id of the page, then shows the list', async () => {
    const stub = stubGraphQL({
      Servers: serversPage([]),
      Datacenter: datacenterDetail(1),
      UpdateDatacenter: updated,
      Datacenters: datacentersPage([])
    })
    const { router } = await renderRoute('/datacenters/dc-1/edit')
    await screen.findByRole('table', { name: 'Servers' })

    fill('Name', '  Renamed  ')
    fill('Provider', '')
    press('Save datacenter')

    await screen.findByRole('table', { name: 'Datacenters' })
    expect(router.state.location.pathname).toBe('/datacenters')
    const [update] = stub.calls.filter((call) => call.operationName === 'UpdateDatacenter')
    expect(update).toMatchObject({ authorization: 'Bearer access:tok-1' })
    expect(update?.variables).toStrictEqual({
      id: 'dc-1',
      input: { name: 'Renamed', provider: null, region: 'region-1', notes: 'Notes 1' }
    })
  })

  it.each([
    ['a field the service refused', 'BAD_USER_INPUT', DATACENTER_REFUSED],
    ['a name that is taken', 'CONFLICT', DATACENTER_NAME_TAKEN],
    ['a datacenter that is gone', 'NOT_FOUND', DATACENTER_GONE],
    ['any other refusal', 'INTERNAL', DATACENTER_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
    stubGraphQL({
      Servers: serversPage([]),
      Datacenter: datacenterDetail(1),
      UpdateDatacenter: refusedWithCode(code, 'a message of the service')
    })
    const { router } = await renderRoute('/datacenters/dc-1/edit')
    await screen.findByLabelText('Name')

    press('Save datacenter')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/datacenters/dc-1/edit')
  })

  it('has a Cancel link back to the list', async () => {
    stubGraphQL({ Servers: serversPage([]), Datacenter: datacenterDetail(1) })
    await renderRoute('/datacenters/dc-1/edit')
    await screen.findByLabelText('Name')

    expect(screen.getByRole('link', { name: 'Cancel datacenter form' })).toHaveAttribute('href', '/datacenters')
  })
})
