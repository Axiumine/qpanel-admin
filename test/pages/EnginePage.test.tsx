import { act, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { NO_SUCH_ENGINE, STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

import { fill } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { pressHeader } from '../helpers/sorting'
import { engineStats, globalStats } from '../helpers/stats'
import { expectLoadFailure, figures, rowsOf } from '../helpers/statsPage'
import { notToasts } from '../helpers/toasts'

const PATH = '/engines/postgres'

/** The page with the figures in. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ EngineStats: engineStats(), ...replies })
  const rendered = await renderRoute(PATH)
  await screen.findByRole('region', { name: 'Versions' })

  return { stub, ...rendered }
}

describe('the engine page', () => {
  it('is in the shell under the name of the engine, and asks the resource service for its figures', async () => {
    const { stub } = await open()

    expect(screen.getByRole('heading', { level: 1, name: 'PostgreSQL' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('font-semibold')
    expect(stub.calls).toEqual([
      {
        operationName: 'EngineStats',
        variables: { engine: 'POSTGRES' },
        url: ENDPOINT.adminResource,
        method: 'POST',
        authorization: 'Bearer access:tok-1',
        credentials: 'include'
      }
    ])
  })

  it.each([
    ['mongodb', 'MongoDB', 'MONGODB'],
    ['redis', 'Redis', 'REDIS'],
    ['mysql', 'MySQL', 'MYSQL']
  ])('asks about the engine the address names: %s', async (slug, label, engine) => {
    const stub = stubGraphQL({ EngineStats: engineStats() })
    await renderRoute(`/engines/${slug}`)

    expect(await screen.findByRole('heading', { level: 1, name: label })).toBeInTheDocument()
    await waitFor(() => {
      expect(stub.calls.map((call) => call.variables)).toEqual([{ engine }])
    })
  })

  it('asks the service again each time it is opened, and never answers from the cache', async () => {
    const { stub, router } = await open()

    await act(() => router.navigate({ to: '/settings' }))
    await act(() => router.navigate({ to: '/engines/$engine', params: { engine: 'postgres' } }))

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2)
    })
  })

  it('says it is loading until the service has answered, and shows no figure', async () => {
    stubGraphQL({ EngineStats: { pending: true } })
    await renderRoute(PATH)

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.getByRole('heading', { level: 1, name: 'PostgreSQL' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: notToasts })).not.toBeInTheDocument()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says nothing of loading, of a failure or of a missing instance once the figures are there', async () => {
    await open()

    expect(screen.queryByText('Loading the statistics…')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('No instances yet.')).not.toBeInTheDocument()
  })

  it('says its own sentence when the figures cannot be read, and shows none', async () => {
    stubGraphQL({ EngineStats: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute(PATH)

    await expectLoadFailure(STATS_LOAD_UNAVAILABLE, 'a message of the service')
  })

  it('counts the instances, the nodes, the datacenters, the accounts and the clients of the engine', async () => {
    await open()

    expect(figures()).toEqual([
      ['Instances', '4'],
      ['Nodes', '9'],
      ['Datacenters', '2'],
      ['Management accounts', '6'],
      ['Clients using it', '5']
    ])
  })

  it('counts the instances of each version, and names the ones whose version is not known', async () => {
    await open()

    expect(rowsOf('Instances by version')).toEqual([
      ['Version', 'Instances'],
      ['17.2', '3'],
      ['Unknown', '1']
    ])
  })

  it('orders the versions by their numbers, with the unknown one last both ways', async () => {
    await open({
      EngineStats: engineStats({
        versions: [
          { version: null, instances: 5 },
          { version: '17.10', instances: 1 },
          { version: '9.6', instances: 2 },
          { version: '17.2', instances: 10 }
        ]
      })
    })
    const table = screen.getByRole('table', { name: 'Instances by version' })
    const versions = () =>
      rowsOf('Instances by version')
        .slice(1)
        .map((cells) => cells[0])

    pressHeader(table, 'Version')
    expect(versions()).toEqual(['9.6', '17.2', '17.10', 'Unknown'])
    pressHeader(table, 'Version')
    expect(versions()).toEqual(['17.10', '17.2', '9.6', 'Unknown'])
    pressHeader(table, 'Instances')
    expect(versions()).toEqual(['17.10', '9.6', 'Unknown', '17.2'])
  })

  it('filters the versions by their text and by how many instances run them', async () => {
    await open()

    fill('Filter Instances min', '2')
    expect(rowsOf('Instances by version').slice(1)).toEqual([['17.2', '3']])
    fill('Filter Instances min', '')
    fill('Filter Version', 'unk')
    // The unknown one has no version, so no text keeps it, whatever its cell says.
    expect(rowsOf('Instances by version').slice(1)).toEqual([])
  })

  it('says there is no instance, in place of an empty table of versions', async () => {
    await open({ EngineStats: engineStats({ instances: 0, versions: [] }) })

    expect(screen.getByRole('region', { name: 'Versions' })).toHaveTextContent('No instances yet.')
    expect(screen.queryByRole('table', { name: 'Instances by version' })).not.toBeInTheDocument()
  })

  it('shows the application databases of this engine only, for each environment', async () => {
    await open()

    expect(rowsOf('Application databases by engine and environment')).toEqual([
      ['Engine', 'Development', 'Testing', 'Staging', 'Production', 'Shared'],
      ['PostgreSQL', '30 / 31', '31 / 32', '32 / 33', '33 / 34', '34 / 35']
    ])
  })

  it('does not show the figures of one engine under the name of another', async () => {
    const { router } = await open({ EngineStats: [engineStats(), { pending: true }] })

    await act(() => router.navigate({ to: '/engines/$engine', params: { engine: 'mysql' } }))

    expect(await screen.findByRole('heading', { level: 1, name: 'MySQL' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
  })

  it.each([
    ['an engine qPanel does not keep', 'oracle'],
    ['the name in upper case', 'POSTGRES']
  ])('says there is no such engine for %s, asks nothing, and offers the way back', async (_label, slug) => {
    const stub = stubGraphQL({ GlobalStats: globalStats() })
    await renderRoute(`/engines/${slug}`)

    expect(screen.getByRole('heading', { level: 1, name: 'Engine' })).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent(NO_SUCH_ENGINE)
    expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/')
    expect(screen.queryByText(/Loading/u)).not.toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })
})
