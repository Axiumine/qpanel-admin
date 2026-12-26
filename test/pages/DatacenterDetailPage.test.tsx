import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen } from '@/components/ui/icons'
import { DATACENTER_GONE, DATACENTER_LOAD_UNAVAILABLE } from '@/datacenters/messages'

import { datacenterDetail, datacentersPage } from '../helpers/datacenters'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'

/** The page of `dc-1`, with no server unless `replies` says otherwise. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Datacenter: datacenterDetail(1), Servers: serversPage([]), ...replies })
  const rendered = await renderRoute('/datacenters/dc-1')

  return { stub, ...rendered }
}

const findHeading = () => screen.findByRole('heading', { level: 1, name: 'Datacenter 1' })
const details = () => within(screen.getByRole('region', { name: 'Details' }))
const lines = () =>
  details()
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent])

describe('the page of a datacenter', () => {
  it('reads the datacenter named in the address and shows every field, the note in italics', async () => {
    const { stub } = await open()
    await findHeading()

    expect(details().getByRole('heading', { level: 2, name: 'Details' })).toBeInTheDocument()
    expect(lines()).toEqual([
      ['Provider', 'Provider 1'],
      ['Region', 'region-1'],
      ['GEO Region', '—'],
      ['Notes', 'Notes 1']
    ])
    expect(details().getByText('Notes 1')).toHaveClass('italic')
    expect(screen.getByText('Created 28/11/2026. Last changed 29/11/2026.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Datacenters' })).toHaveClass('font-semibold')
    expect(screen.queryByText('Loading the datacenter…')).not.toBeInTheDocument()
    // No form is open: the only fields are the filters of the servers.
    expect(document.querySelector('form')).toBeNull()
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Datacenter',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'dc-1' }
    })
  })

  it('shows its servers, with the button that adds one', async () => {
    const { stub } = await open()
    await findHeading()

    const servers = within(screen.getByRole('region', { name: 'Servers' }))
    expect(await servers.findByText('No servers yet.')).toBeInTheDocument()
    expect(servers.getByRole('button', { name: 'Add server' })).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenter', 'Servers'])
    expect(stub.calls[1]?.variables).toMatchObject({ idDatacenter: 'dc-1' })
  })

  it('links to the form that edits it', async () => {
    const { router } = await open()
    await findHeading()

    const edit = screen.getByRole('link', { name: 'Edit datacenter' })
    expect(edit).toHaveAttribute('href', '/datacenters/dc-1/edit')
    expectIconButton(edit, 'Edit datacenter', IconPen)
    fireEvent.click(edit)
    await screen.findByRole('heading', { level: 1, name: 'Edit datacenter' })
    expect(router.state.location.pathname).toBe('/datacenters/dc-1/edit')
  })

  it('shows a dash where there is no provider, region or note', async () => {
    await open({ Datacenter: datacenterDetail(1, { idDatacenterProvider: null, providerName: null, region: null, notes: '' }) })
    await findHeading()

    expect(lines()).toEqual([
      ['Provider', '—'],
      ['Region', '—'],
      ['GEO Region', '—'],
      ['Notes', '—']
    ])
    expect(details().getAllByText('—')[2]).not.toHaveClass('italic')
  })

  it('says it is loading until the datacenter is read, and asks nothing about its servers before', async () => {
    const { stub } = await open({ Datacenter: { pending: true } })

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenter…')
    expect(screen.getByRole('heading', { level: 1, name: 'Datacenter' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Servers' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit datacenter' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['Datacenter'])
  })

  it.each([
    ['a datacenter that is gone', 'NOT_FOUND', DATACENTER_GONE],
    ['any other refusal', 'INTERNAL', DATACENTER_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows nothing of it', async (_label, code, sentence) => {
    await open({ Datacenter: refusedWithCode(code, 'a message of the service') })

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the datacenter…')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Servers' })).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened', async () => {
    const { stub, router } = await open({ Datacenters: datacentersPage([]) })
    await findHeading()

    fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
    await screen.findByRole('table', { name: 'Datacenters' })
    await router.navigate({ to: '/datacenters/$id', params: { id: 'dc-1' } })
    await findHeading()

    await waitFor(() => {
      expect(stub.calls.filter((call) => call.operationName === 'Datacenter')).toHaveLength(2)
    })
  })
})
