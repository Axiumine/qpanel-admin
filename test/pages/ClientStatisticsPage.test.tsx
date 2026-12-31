import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { CLIENT_GONE } from '@/clients/messages'
import { STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

import { clientReply } from '../helpers/clients'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { clientHeading, clientStatistics } from '../helpers/stats'
import { expectLoadFailure, figures, rowsOf } from '../helpers/statsPage'

const PATH = '/clients/cli-1/statistics'

/** The page with the figures in. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ ClientHeading: clientHeading(), ClientStatistics: clientStatistics(), ...replies })
  const rendered = await renderRoute(PATH)
  await screen.findByRole('heading', { level: 1, name: 'Acme S.r.l.' })

  return { stub, ...rendered }
}

/** The two tabs of a client: where each leads, and which says it is the open one. */
const tabs = () =>
  within(screen.getByRole('navigation', { name: 'Client pages' }))
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')])

describe('the client statistics page', () => {
  // The service takes one root field per operation: the name that heads the page and the figures are two requests, and each has one.
  it('is in the shell under the name of the client, and asks the resource service for its name and its figures, one root field each', async () => {
    const { stub } = await open()
    const call = (operationName: string) => ({
      operationName,
      variables: { id: 'cli-1' },
      url: ENDPOINT.adminResource,
      method: 'POST',
      authorization: 'Bearer access:tok-1',
      credentials: 'include'
    })

    expect(screen.getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(stub.calls).toEqual([call('ClientHeading'), call('ClientStatistics')])
  })

  it('asks the service again each time it is opened, and never answers from the cache', async () => {
    const { stub, router } = await open()

    await act(() => router.navigate({ to: '/settings' }))
    await act(() => router.navigate({ to: '/clients/$id/statistics', params: { id: 'cli-1' } }))

    await waitFor(() => {
      expect(stub.calls).toHaveLength(4)
    })
  })

  it('says it is loading until the service has answered, and shows no figure and no tab', async () => {
    stubGraphQL({ ClientHeading: clientHeading(), ClientStatistics: { pending: true } })
    await renderRoute(PATH)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.getByRole('heading', { level: 1, name: 'Client statistics' })).toBeInTheDocument()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Client pages' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says nothing of loading, of a failure or of a missing domain once the figures are there', async () => {
    await open()

    expect(screen.queryByText('Loading the statistics…')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('This client has no domain.')).not.toBeInTheDocument()
  })

  it.each([
    ['a client that is gone', 'NOT_FOUND', CLIENT_GONE],
    ['any other refusal', 'INTERNAL', STATS_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no figure', async (_label, code, sentence) => {
    stubGraphQL({
      ClientHeading: refusedWithCode(code, 'a message of the service'),
      ClientStatistics: refusedWithCode(code, 'a message of the service')
    })
    await renderRoute(PATH)

    await expectLoadFailure(sentence, 'a message of the service')
    expect(screen.getByRole('heading', { level: 1, name: 'Client statistics' })).toBeInTheDocument()
  })

  it.each([
    [
      'the name',
      { ClientHeading: refusedWithCode('NOT_FOUND', 'a message of the service'), ClientStatistics: clientStatistics() }
    ],
    [
      'the figures',
      { ClientHeading: clientHeading(), ClientStatistics: refusedWithCode('NOT_FOUND', 'a message of the service') }
    ]
  ])('is the page of the refusal of either request: when only %s are refused, nothing is shown', async (_label, replies) => {
    stubGraphQL(replies)
    await renderRoute(PATH)

    await expectLoadFailure(CLIENT_GONE, 'a message of the service')
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Client pages' })).not.toBeInTheDocument()
  })

  it('shows nothing while only the name has come, and nothing while only the figures have', async () => {
    stubGraphQL({ ClientHeading: clientHeading(), ClientStatistics: { pending: true } })
    await renderRoute(PATH)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.queryByRole('heading', { name: 'Acme S.r.l.' })).not.toBeInTheDocument()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
  })

  it('shows the counts and the money of the client', async () => {
    await open()

    expect(figures()).toEqual([
      ['Domains', '3'],
      ['Subdomains', '7'],
      ['Services', '5'],
      ['Notes', '2'],
      ['Yearly recurring revenue', '€1,234.50'],
      ['One-off revenue', '€25.00']
    ])
  })

  it('shows the domain that expires next, with its day and how long it has, linked to its page', async () => {
    await open()

    const panel = screen.getByRole('region', { name: 'Next expiry' })
    expect(within(panel).getByRole('link', { name: 'acme.example.test' })).toHaveAttribute('href', '/domains/dom-1')
    expect(panel).toHaveTextContent('10/12/2026')
    expect(within(panel).getByText('12 days')).toBeInTheDocument()
  })

  it('says a client with no domain has none, and links to none', async () => {
    await open({ ClientStatistics: clientStatistics({ nextExpiry: null }) })

    const panel = screen.getByRole('region', { name: 'Next expiry' })
    expect(panel).toHaveTextContent('This client has no domain.')
    expect(within(panel).queryByRole('link')).not.toBeInTheDocument()
  })

  it('shows the application databases the client reaches, for each engine and environment', async () => {
    await open()

    expect(screen.getByRole('region', { name: 'Application databases' })).toHaveTextContent(
      "The databases linked to this client's subdomains."
    )
    expect(rowsOf('Application databases by engine and environment')).toEqual([
      ['Engine', 'Development', 'Testing', 'Staging', 'Production', 'Shared'],
      ['MongoDB', '10 / 11', '11 / 12', '12 / 13', '13 / 14', '14 / 15'],
      ['Redis', '20 / 21', '21 / 22', '22 / 23', '23 / 24', '24 / 25'],
      ['PostgreSQL', '30 / 31', '31 / 32', '32 / 33', '33 / 34', '34 / 35'],
      ['MySQL', '40 / 41', '41 / 42', '42 / 43', '43 / 44', '44 / 45'],
      ['Neo4j', '—', '—', '—', '—', '—'],
      ['Qdrant', '—', '—', '—', '—', '—']
    ])
  })

  it('does not show the figures of one client under the address of another', async () => {
    const { router } = await open({
      ClientHeading: [clientHeading(), { pending: true }],
      ClientStatistics: [clientStatistics(), { pending: true }]
    })

    await act(() => router.navigate({ to: '/clients/$id/statistics', params: { id: 'cli-2' } }))

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.queryByRole('heading', { name: 'Acme S.r.l.' })).not.toBeInTheDocument()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
  })

  describe('the tabs of a client', () => {
    it('lead to its details and its statistics, and mark this one as open', async () => {
      await open()

      expect(tabs()).toEqual([
        ['Details', '/clients/cli-1', null],
        ['Statistics', '/clients/cli-1/statistics', 'page']
      ])
    })

    it('go from the statistics to the details and back, marking the open one', async () => {
      const { router } = await open({ Client: clientReply() })

      fireEvent.click(screen.getByRole('link', { name: 'Details' }))

      expect(await screen.findByRole('region', { name: 'Identity' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/clients/cli-1')
      expect(tabs()).toEqual([
        ['Details', '/clients/cli-1', 'page'],
        ['Statistics', '/clients/cli-1/statistics', null]
      ])

      fireEvent.click(screen.getByRole('link', { name: 'Statistics' }))

      expect(await screen.findByRole('region', { name: 'Next expiry' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/clients/cli-1/statistics')
    })
  })
})
