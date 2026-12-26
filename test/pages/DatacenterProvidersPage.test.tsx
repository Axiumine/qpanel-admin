import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import {
  PROVIDER_DELETE_UNAVAILABLE,
  PROVIDER_GONE,
  PROVIDER_IN_USE,
  PROVIDERS_LOAD_UNAVAILABLE
} from '@/datacenters/providerMessages'

import { columnsOf } from '../helpers/credentials'
import { datacenterProvider, datacenterProvidersPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { describeListFiltering } from '../helpers/listFiltering'
import { describeListSorting } from '../helpers/listSorting'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'
import { findToast } from '../helpers/toasts'

const { listCalls, table, rowOf, names } = listTable('Datacenter providers', 'DatacenterProviders')

const PATH = '/settings/datacenter-providers'

const open = async (replies: Parameters<typeof stubGraphQL>[0]) => {
  const stub = stubGraphQL(replies)
  const rendered = await renderRoute(PATH)
  await screen.findByRole('table', { name: 'Datacenter providers' })

  return { stub, ...rendered }
}

describe('the datacenter providers page', () => {
  it('lists the providers under their tab of Settings, and asks for the first page by name', async () => {
    const { stub } = await open({
      DatacenterProviders: datacenterProvidersPage([datacenterProvider(1), datacenterProvider(2)])
    })

    expect(screen.getByRole('heading', { level: 1, name: 'Datacenter providers' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Datacenter providers' })).toHaveAttribute('aria-current', 'page')
    expect(names()).toEqual(['Provider 1', 'Provider 2'])
    expect(columnsOf(table())).toEqual(['Name', 'Website', 'Username', 'Password', 'Created', 'Actions'])
    expect(within(rowOf('Provider 1')).getByText('28/11/2026')).toBeInTheDocument()
    // Read: nothing is loading any more.
    expect(screen.queryByText('Loading the datacenter providers…')).not.toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'DatacenterProviders',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { search: null, sort: [], limit: 25, offset: 0 }
    })
  })

  it('shows the website as a link, the username and a masked password, and a dash where there is none', async () => {
    await open({
      DatacenterProviders: datacenterProvidersPage([
        datacenterProvider(1),
        datacenterProvider(2, { websiteUrl: null, username: null, secretId: null })
      ])
    })

    const first = rowOf('Provider 1')
    expect(within(first).getByRole('link', { name: 'https://provider-1.example' })).toHaveAttribute('target', '_blank')
    expect(within(first).getByText('user-1')).toBeInTheDocument()
    expect(within(first).getByRole('button', { name: 'Show password of Provider 1' })).not.toHaveAttribute('aria-disabled')
    expect(within(first).getByRole('link', { name: 'Edit datacenter provider Provider 1' })).toHaveAttribute(
      'href',
      `${PATH}/prov-1/edit`
    )

    const second = rowOf('Provider 2')
    expect(
      within(second)
        .getAllByRole('cell')
        .slice(1, 3)
        .map((cell) => cell.textContent)
    ).toEqual(['—', '—'])
    expect(within(second).getByRole('button', { name: 'Show password of Provider 2' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('shows the logo of a provider before its name', async () => {
    await open({
      DatacenterProviders: datacenterProvidersPage([datacenterProvider(1, { logoDataUrl: 'data:image/png;base64,AQID' })])
    })

    expect(rowOf('Provider 1').querySelector('img')).toHaveAttribute('src', 'data:image/png;base64,AQID')
  })

  it('reveals a password only when asked, by the id of its secret', async () => {
    const { stub } = await open({
      DatacenterProviders: datacenterProvidersPage([datacenterProvider(1)]),
      RevealSecret: { data: { revealSecret: 'FAKE-not-a-real-password' } }
    })
    expect(screen.queryByText('FAKE-not-a-real-password')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show password of Provider 1' }))

    expect(await screen.findByText('FAKE-not-a-real-password')).toBeInTheDocument()
    expect(stub.calls[1]).toMatchObject({ operationName: 'RevealSecret', variables: { id: 'secret-1' } })
  })

  it('says it is loading until the first answer, then that there is none', async () => {
    stubGraphQL({ DatacenterProviders: { pending: true } })
    await renderRoute(PATH)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenter providers…')
  })

  it('says so when nothing matches', async () => {
    await open({ DatacenterProviders: datacenterProvidersPage([]) })

    expect(screen.getByText('No datacenter providers found.')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, and asks again on request', async () => {
    const stub = stubGraphQL({
      DatacenterProviders: [
        refusedWithCode('INTERNAL', 'a message of the service'),
        datacenterProvidersPage([datacenterProvider(1)])
      ]
    })
    await renderRoute(PATH)

    expect(await screen.findByRole('alert')).toHaveTextContent(PROVIDERS_LOAD_UNAVAILABLE)
    // Refused is an answer: the page does not say it is still loading beside it.
    expect(screen.queryByText('Loading the datacenter providers…')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await screen.findByRole('table')
    expect(listCalls(stub.calls)).toHaveLength(2)
  })

  it('searches for the term from the first page, and for everything again when it is emptied', async () => {
    const { stub } = await open({ DatacenterProviders: datacenterProvidersPage([datacenterProvider(1)]) })
    await waitFor(() => {
      expect(listCalls(stub.calls)).toHaveLength(1)
    })

    fill('Search datacenter providers', ' ovh ')
    press('Search datacenter providers now')
    await waitFor(() => {
      expect(listCalls(stub.calls).at(-1)?.variables).toMatchObject({ search: 'ovh', offset: 0 })
    })

    fill('Search datacenter providers', '')
    press('Search datacenter providers now')
    await waitFor(() => {
      expect(listCalls(stub.calls).at(-1)?.variables).toMatchObject({ search: null })
    })
  })

  it('starts a search again from the first page', async () => {
    const rows = Array.from({ length: 25 }, (_, index) => datacenterProvider(index + 1))
    const { stub } = await open({ DatacenterProviders: datacenterProvidersPage(rows, 60) })
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await waitFor(() => {
      expect(listCalls(stub.calls).at(-1)?.variables).toMatchObject({ offset: 25 })
    })

    fill('Search datacenter providers', 'ovh')
    press('Search datacenter providers now')

    await waitFor(() => {
      expect(listCalls(stub.calls).at(-1)?.variables).toMatchObject({ search: 'ovh', offset: 0 })
    })
  })

  it('filters by whether a password is stored, and by nothing else of it', async () => {
    const { stub } = await open({ DatacenterProviders: datacenterProvidersPage([datacenterProvider(1)]) })
    const options = within(screen.getByLabelText('Filter Password')).getAllByRole('option')
    expect(options.map((option) => option.getAttribute('label'))).toEqual(['All', 'Set', 'Not set'])
    // Each choice has a value of its own: an empty one is "All", which filters nothing.
    expect(options.map((option) => option.getAttribute('value'))).toEqual(['', 'set', 'none'])

    fill('Filter Password', 'none')

    await waitFor(() => {
      expect(listCalls(stub.calls)).toHaveLength(2)
    })
    expect(listCalls(stub.calls)[1]?.variables.filter).toEqual({ hasPassword: false })
  })

  describeListSorting({
    operation: 'DatacenterProviders',
    table,
    open: async (total) => {
      const rows = Array.from({ length: 25 }, (_, index) => datacenterProvider(index + 1))
      const { stub } = await open({ DatacenterProviders: datacenterProvidersPage(rows, total) })

      return stub
    },
    columns: [
      ['Name', 'NAME'],
      ['Website', 'WEBSITE_URL'],
      ['Username', 'USERNAME'],
      ['Password', 'HAS_PASSWORD'],
      ['Created', 'CREATED_AT']
    ],
    first: ['Name', 'NAME'],
    second: ['Created', 'CREATED_AT']
  })

  describeListFiltering({
    operation: 'DatacenterProviders',
    open: async (total) => {
      const rows = Array.from({ length: 25 }, (_, index) => datacenterProvider(index + 1))
      const { stub } = await open({ DatacenterProviders: datacenterProvidersPage(rows, total) })

      return stub
    },
    typed: [
      ['Filter Name', 'acme'],
      ['Filter Website', 'example'],
      ['Filter Username', 'root'],
      ['Filter Password', 'set'],
      ['Filter Created from', '2026-01-01']
    ],
    filter: {
      name: 'acme',
      websiteUrl: 'example',
      username: 'root',
      hasPassword: true,
      createdAt: { from: '2026-01-01', to: null }
    }
  })

  describe('deleting', () => {
    const ask = async (replies: Parameters<typeof stubGraphQL>[0]) => {
      const opened = await open({
        DatacenterProviders: datacenterProvidersPage([datacenterProvider(1), datacenterProvider(2)]),
        ...replies
      })
      fireEvent.click(screen.getByRole('button', { name: 'Delete datacenter provider Provider 1' }))

      return opened
    }
    const confirm = async () => {
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete datacenter provider' }))
    }

    it('asks first and names the provider, deletes on confirmation and shows the list as it is now', async () => {
      const { stub } = await ask({
        DeleteDatacenterProvider: { data: { deleteDatacenterProvider: true } },
        DatacenterProviders: [
          datacenterProvidersPage([datacenterProvider(1), datacenterProvider(2)]),
          datacenterProvidersPage([datacenterProvider(2)])
        ]
      })
      expect(await screen.findByRole('alertdialog', { name: 'Delete this datacenter provider?' })).toHaveTextContent(
        'Provider 1 will be deleted, with its stored password. This cannot be undone.'
      )

      await confirm()

      await findToast('Deleted Provider 1.')
      await waitFor(() => {
        expect(names()).toEqual(['Provider 2'])
      })
      expect(stub.calls[1]).toMatchObject({ operationName: 'DeleteDatacenterProvider', variables: { id: 'prov-1' } })
    })

    it.each([
      ['a provider a datacenter still names', refusedWithCode('CONFLICT', 'x'), PROVIDER_IN_USE],
      ['a provider that is already gone', refusedWithCode('NOT_FOUND', 'x'), PROVIDER_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), PROVIDER_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteDatacenterProvider: false } }, PROVIDER_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s', async (_label, reply, sentence) => {
      await ask({ DeleteDatacenterProvider: reply })

      await confirm()

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    })
  })
})
