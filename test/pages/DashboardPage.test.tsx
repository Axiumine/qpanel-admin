import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { appDatabaseRows, engineStats, globalStats, noRevenue } from '../helpers/stats'
import { barsOf, expectLoadFailure, figures, rowsOf } from '../helpers/statsPage'
import { notToasts } from '../helpers/toasts'

/** The dashboard with the figures in. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ GlobalStats: globalStats(), ...replies })
  const rendered = await renderRoute('/')
  await screen.findByRole('region', { name: 'Domain expiry' })

  return { stub, ...rendered }
}

const region = (name: string) => screen.getByRole('region', { name })

describe('the dashboard', () => {
  it('is in the shell, and asks the resource service for the figures', async () => {
    const { stub } = await open()

    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('font-semibold')
    expect(stub.calls).toEqual([
      {
        operationName: 'GlobalStats',
        variables: {},
        url: ENDPOINT.adminResource,
        method: 'POST',
        authorization: 'Bearer access:tok-1',
        credentials: 'include'
      }
    ])
  })

  it('asks the service again each time it is opened, and never answers from the cache', async () => {
    const { stub, router } = await open()

    await act(() => router.navigate({ to: '/settings' }))
    await act(() => router.navigate({ to: '/' }))

    await waitFor(() => {
      expect(stub.calls).toHaveLength(2)
    })
  })

  it('says it is loading until the service has answered, and shows no figure', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the statistics…')
    expect(screen.queryByRole('region', { name: notToasts })).not.toBeInTheDocument()
    expect(screen.queryByRole('term')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says nothing of loading or of a failure once the figures are there', async () => {
    await open()

    expect(screen.queryByText('Loading the statistics…')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('No registrars yet.')).not.toBeInTheDocument()
    expect(screen.queryByText('No client has yearly revenue yet.')).not.toBeInTheDocument()
  })

  it('says its own sentence when the figures cannot be read, and shows none', async () => {
    stubGraphQL({ GlobalStats: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/')

    await expectLoadFailure(STATS_LOAD_UNAVAILABLE, 'a message of the service')
  })

  it('counts what the agency keeps', async () => {
    await open()

    // The first six names of the page: the revenue panel has figures of its own further down.
    expect(figures().slice(0, 6)).toEqual([
      ['Active clients', '12'],
      ['Archived clients', '3'],
      ['Domains', '25'],
      ['Subdomains', '40'],
      ['Services', '31'],
      ['Datacenters', '4']
    ])
  })

  it('shows how many domains have expired or will soon, each bar against the longest, and says how they are counted', async () => {
    await open()

    expect(barsOf('Domains by expiry')).toEqual([
      ['Expired1 domain', '12.5%'],
      ['Within 30 days2 domains', '25%'],
      ['Within 60 days5 domains', '62.5%'],
      ['Within 90 days8 domains', '100%']
    ])
    expect(region('Domain expiry')).toHaveTextContent(
      'Counted from today (UTC). Each window includes the shorter ones, and a domain that has expired is in none of them.'
    )
  })

  it('draws no bar at all when no domain is expiring', async () => {
    await open({ GlobalStats: globalStats({ expiry: { expired: 0, within30Days: 0, within60Days: 0, within90Days: 0 } }) })

    expect(barsOf('Domains by expiry')).toEqual([
      ['Expired0 domains', '0%'],
      ['Within 30 days0 domains', '0%'],
      ['Within 60 days0 domains', '0%'],
      ['Within 90 days0 domains', '0%']
    ])
  })

  it('counts the passwords unchanged for more than 12 months, by whose they are and in all, and says what counts', async () => {
    await open()

    expect(rowsOf('Old passwords by owner')).toEqual([
      ['Belongs to', 'Passwords'],
      ['Management accounts', '7'],
      ['Application database users', '2'],
      ['Total', '9']
    ])
    expect(region('Passwords older than 12 months')).toHaveTextContent(
      'Stored passwords that have not changed for more than 12 months (UTC). Replacing the master key does not change a password.'
    )
  })

  describe('the revenue', () => {
    it('shows the yearly and the one-off money, in euro', async () => {
      await open()

      expect(figures(region('Revenue'))).toEqual([
        ['Yearly recurring revenue', '€12,345.00'],
        ['One-off revenue', '€0.99']
      ])
    })

    it('shows each registrar with its money and its domains, in the order of the service', async () => {
      await open()

      expect(barsOf('Yearly revenue by registrar')).toEqual([
        ['Gandi€1,000.00 a year, €50.00 one-off, 20 domains', '100%'],
        ['Aruba€250.00 a year, €0.00 one-off, 1 domain', '25%'],
        ['OVH€0.00 a year, €0.00 one-off, 0 domains', '0%']
      ])
      expect(region('Revenue')).toHaveTextContent('Domains only: a service has no registrar.')
    })

    it('lists the top clients with their money, each a link to its page', async () => {
      await open()

      expect(rowsOf('Top clients')).toEqual([
        ['Client', 'Yearly revenue', 'One-off revenue'],
        ['Acme S.r.l.', '€900.00', '€12.50'],
        ['Beta S.p.A.', '€300.00', '€0.00']
      ])
      expect(screen.getByRole('link', { name: 'Acme S.r.l.' })).toHaveAttribute('href', '/clients/cli-1')
      expect(screen.getByRole('link', { name: 'Beta S.p.A.' })).toHaveAttribute('href', '/clients/cli-2')
    })

    it('says there is no registrar and no paying client yet, in place of an empty chart and an empty table', async () => {
      await open({ GlobalStats: globalStats({ revenue: noRevenue() }) })

      expect(screen.getByText('No registrars yet.')).toBeInTheDocument()
      expect(screen.getByText('No client has yearly revenue yet.')).toBeInTheDocument()
      expect(screen.queryByRole('list', { name: 'Yearly revenue by registrar' })).not.toBeInTheDocument()
      expect(screen.queryByRole('table', { name: 'Top clients' })).not.toBeInTheDocument()
    })
  })

  describe('the databases', () => {
    it('counts the instances and the nodes of each engine, which links to its page', async () => {
      await open()

      expect(rowsOf('Database instances by engine')).toEqual([
        ['Engine', 'Instances', 'Nodes'],
        ['MongoDB', '2', '5'],
        ['Redis', '1', '6'],
        ['PostgreSQL', '3', '7'],
        ['MySQL', '0', '0']
      ])
      const table = within(screen.getByRole('table', { name: 'Database instances by engine' }))
      expect(table.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
        '/engines/mongodb',
        '/engines/redis',
        '/engines/postgres',
        '/engines/mysql'
      ])
    })

    it('opens the page of the engine that is pressed', async () => {
      const { router } = await open({ EngineStats: engineStats() })

      fireEvent.click(screen.getByRole('link', { name: 'PostgreSQL' }))

      expect(await screen.findByRole('heading', { level: 1, name: 'PostgreSQL' })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/engines/postgres')
    })

    it('shows the application databases and users of each engine in each environment', async () => {
      await open()

      expect(rowsOf('Application databases by engine and environment')).toEqual([
        ['Engine', 'Development', 'Testing', 'Staging', 'Production', 'Shared'],
        ['MongoDB', '10 / 11', '11 / 12', '12 / 13', '13 / 14', '14 / 15'],
        ['Redis', '20 / 21', '21 / 22', '22 / 23', '23 / 24', '24 / 25'],
        ['PostgreSQL', '30 / 31', '31 / 32', '32 / 33', '33 / 34', '34 / 35'],
        ['MySQL', '40 / 41', '41 / 42', '42 / 43', '43 / 44', '44 / 45']
      ])
      expect(region('Application databases')).toHaveTextContent(
        'Databases / users. Shared: instances that serve more than one environment.'
      )
    })

    it('shows a dash where the service gave no row', async () => {
      await open({ GlobalStats: globalStats({ appDatabases: appDatabaseRows('REDIS', 20).slice(0, 1) }) })

      expect(rowsOf('Application databases by engine and environment').slice(1)).toEqual([
        ['MongoDB', '—', '—', '—', '—', '—'],
        ['Redis', '20 / 21', '—', '—', '—', '—'],
        ['PostgreSQL', '—', '—', '—', '—', '—'],
        ['MySQL', '—', '—', '—', '—', '—']
      ])
    })
  })
})
