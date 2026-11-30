import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPlus } from '@/components/ui/icons'
import { DATACENTERS_FILTER_UNAVAILABLE, INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'

import { datacenterOptionsPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff } from '../helpers/icons'
import { instance, instanceRows, instancesPage } from '../helpers/instances'
import { renderRoute } from '../helpers/render'

const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'DbInstances')

const table = () => screen.getByRole('table', { name: 'Instances' })
const header = (name: string) => within(table()).getByRole('columnheader', { name })
const rowOf = (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement
const names = () =>
  within(table())
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)

const waitForCalls = async (calls: readonly GraphQLCall[], count: number) => {
  await waitFor(() => {
    expect(listCalls(calls)).toHaveLength(count)
  })
}

const DATACENTERS = datacenterOptionsPage([
  { id: 'dc-1', name: 'Hetzner FSN1' },
  { id: 'dc-2', name: 'Home rack' }
])

/** What the page asks for when nothing is chosen. */
const FIRST_PAGE = {
  search: null,
  sort: { field: 'NAME', direction: 'ASC' },
  limit: 25,
  offset: 0,
  engine: null,
  environment: null,
  idDatacenter: null
}

/** The first page shown, and the datacenters of the filter in. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ DbInstances: instancesPage(instanceRows(1, 2)), DatacenterOptions: DATACENTERS, ...replies })
  const rendered = await renderRoute('/instances')
  await screen.findByRole('table', { name: 'Instances' })
  await screen.findByRole('option', { name: 'Home rack' })

  return { stub, ...rendered }
}

describe('the instances page', () => {
  it('lists the instances, in the shell, and asks for the first page by name, with no filter', async () => {
    const stub = stubGraphQL({ DbInstances: instancesPage(instanceRows(1, 2)), DatacenterOptions: DATACENTERS })
    await renderRoute('/instances')

    await screen.findByRole('table', { name: 'Instances' })
    expect(screen.getByRole('heading', { level: 1, name: 'Instances' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Instances' })).toHaveClass('font-semibold')
    expect(names()).toEqual(['Instance 1', 'Instance 2'])
    expect(screen.getByText('1–2 of 2')).toBeInTheDocument()
    expect(screen.queryByText('Loading the instances…')).not.toBeInTheDocument()
    expect(screen.queryByText('No instances found.')).not.toBeInTheDocument()
    expectIconButton(screen.getByRole('link', { name: 'New instance' }), 'New instance', IconPlus, 'primary')
    expect(listCalls(stub.calls)).toHaveLength(1)
    expect(listCalls(stub.calls)[0]).toMatchObject({
      operationName: 'DbInstances',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: FIRST_PAGE
    })
  })

  it('shows each instance with its engine, topology, datacenters, every environment, nodes and created day', async () => {
    const at = (id: string, idDatacenter: string, datacenterName: string) => ({ id, idDatacenter, datacenterName })
    await open({
      DbInstances: instancesPage([
        instance(1, {
          engine: 'MONGODB',
          topology: 'REPLICA_SET',
          environments: ['PRODUCTION'],
          nodes: [at('a', 'dc-2', 'Home rack'), at('b', 'dc-1', 'Hetzner FSN1'), at('c', 'dc-2', 'Home rack')]
        }),
        instance(2, {
          engine: 'REDIS',
          topology: 'SENTINEL',
          environments: ['DEVELOPMENT', 'TESTING', 'PRODUCTION'],
          nodes: [at('a', 'dc-1', 'Hetzner FSN1')]
        })
      ])
    })

    const cells = (name: string) =>
      within(rowOf(name))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    expect(cells('Instance 1')).toEqual([
      'Instance 1',
      'MongoDB',
      'Replica set',
      'Home rack, Hetzner FSN1',
      'Production',
      '3 nodes',
      '2026-11-28'
    ])
    expect(cells('Instance 2')).toEqual([
      'Instance 2',
      'Redis',
      'Sentinel',
      'Hetzner FSN1',
      'Development, Testing, Production',
      '1 node',
      '2026-11-28'
    ])
    expect(
      within(table())
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent)
    ).toEqual(['Name▲', 'Engine', 'Topology', 'Datacenter', 'Environments', 'Nodes', 'Created'])
  })

  it('wraps a long list of datacenters inside its column', async () => {
    await open()

    expect(within(rowOf('Instance 1')).getByText('Hetzner FSN1')).toHaveClass('block', 'min-w-32', 'wrap-anywhere')
  })

  it('calls each topology by the name its engine gives it', async () => {
    await open({
      DbInstances: instancesPage([
        instance(1, { engine: 'REDIS', topology: 'REPLICA_SET' }),
        instance(2, { engine: 'POSTGRES', topology: 'REPLICA_SET' }),
        instance(3, { engine: 'MYSQL', topology: 'CLUSTER' }),
        instance(4, { engine: 'MONGODB', topology: 'SHARDED' })
      ])
    })

    expect(
      [1, 2, 3, 4].map((number) => within(rowOf(`Instance ${String(number)}`)).getAllByRole('cell')[2]?.textContent)
    ).toEqual(['Master with replicas', 'Primary with standbys', 'Cluster (InnoDB, Galera, NDB)', 'Sharded cluster'])
  })

  it('links each name to the page of the instance, and the new instance form', async () => {
    await open()

    expect(screen.getByRole('link', { name: 'Instance 2' })).toHaveAttribute('href', '/instances/ins-2')
    expect(screen.getByRole('link', { name: 'New instance' })).toHaveAttribute('href', '/instances/new')
  })

  it('says it is loading until the first answer', async () => {
    stubGraphQL({ DbInstances: { pending: true }, DatacenterOptions: DATACENTERS })
    await renderRoute('/instances')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the instances…')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    stubGraphQL({ DbInstances: instancesPage([]), DatacenterOptions: DATACENTERS })
    await renderRoute('/instances')

    expect(await screen.findByText('No instances found.')).toBeInTheDocument()
    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })

  it('says a fixed sentence when the list cannot be read, never the service text', async () => {
    stubGraphQL({ DbInstances: refusedWithCode('INTERNAL', 'a message of the service'), DatacenterOptions: DATACENTERS })
    await renderRoute('/instances')

    expect(await screen.findByRole('alert')).toHaveTextContent(INSTANCES_LOAD_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the instances…')).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened', async () => {
    const { stub } = await open()

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'Instances' }))
    await screen.findByRole('table')

    expect(listCalls(stub.calls)).toHaveLength(2)
  })

  describe('the filters', () => {
    it('offers every engine and every environment, and the datacenters of the service, each starting on "all"', async () => {
      await open()

      expect(screen.getByLabelText('Engine')).toHaveValue('')
      expect(
        within(screen.getByLabelText('Engine'))
          .getAllByRole('option')
          .map((option) => option.textContent)
      ).toEqual(['All engines', 'MongoDB', 'Redis', 'PostgreSQL', 'MySQL'])
      expect(screen.getByLabelText('Environment')).toHaveValue('')
      expect(
        within(screen.getByLabelText('Environment'))
          .getAllByRole('option')
          .map((option) => option.textContent)
      ).toEqual(['All environments', 'Development', 'Testing', 'Staging', 'Production'])
      expect(screen.getByLabelText('Datacenter')).toHaveValue('')
      expect(
        within(screen.getByLabelText('Datacenter'))
          .getAllByRole('option')
          .map((option) => option.textContent)
      ).toEqual(['All datacenters', 'Hetzner FSN1', 'Home rack'])
    })

    it('needs no warning on the environment filter: every instance that serves the one chosen is listed', async () => {
      await open()

      expect(screen.getByLabelText('Environment')).not.toHaveAccessibleDescription()
    })

    it.each([
      ['Engine', 'MYSQL', { engine: 'MYSQL' }],
      ['Environment', 'STAGING', { environment: 'STAGING' }],
      ['Datacenter', 'dc-2', { idDatacenter: 'dc-2' }]
    ])('sends the %s chosen, from the first row, and nothing else', async (label, value, expected) => {
      const { stub } = await open({
        DbInstances: [instancesPage(instanceRows(1, 25), 60), instancesPage([]), instancesPage([])]
      })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fireEvent.change(screen.getByLabelText(label), { target: { value } })

      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toStrictEqual({ ...FIRST_PAGE, ...expected })
    })

    it('combines the filters with the search', async () => {
      const { stub } = await open({ DbInstances: instancesPage([]) })

      fireEvent.change(screen.getByLabelText('Engine'), { target: { value: 'POSTGRES' } })
      await waitForCalls(stub.calls, 2)
      fireEvent.change(screen.getByLabelText('Environment'), { target: { value: 'PRODUCTION' } })
      await waitForCalls(stub.calls, 3)
      fireEvent.change(screen.getByLabelText('Datacenter'), { target: { value: 'dc-1' } })
      await waitForCalls(stub.calls, 4)
      fill('Search instances', ' main ')
      press('Search instances now')
      await waitForCalls(stub.calls, 5)

      expect(listCalls(stub.calls)[4]?.variables).toStrictEqual({
        ...FIRST_PAGE,
        search: 'main',
        engine: 'POSTGRES',
        environment: 'PRODUCTION',
        idDatacenter: 'dc-1'
      })
    })

    it('shows everything again when a filter goes back to "all"', async () => {
      const { stub } = await open({ DbInstances: instancesPage([]) })
      fireEvent.change(screen.getByLabelText('Engine'), { target: { value: 'REDIS' } })
      fireEvent.change(screen.getByLabelText('Environment'), { target: { value: 'TESTING' } })
      fireEvent.change(screen.getByLabelText('Datacenter'), { target: { value: 'dc-1' } })
      await waitFor(() => {
        expect(listCalls(stub.calls).at(-1)?.variables).toMatchObject({
          engine: 'REDIS',
          environment: 'TESTING',
          idDatacenter: 'dc-1'
        })
      })

      fireEvent.change(screen.getByLabelText('Engine'), { target: { value: '' } })
      fireEvent.change(screen.getByLabelText('Environment'), { target: { value: '' } })
      fireEvent.change(screen.getByLabelText('Datacenter'), { target: { value: '' } })

      await waitFor(() => {
        expect(listCalls(stub.calls).at(-1)?.variables).toStrictEqual(FIRST_PAGE)
      })
    })

    it('says a fixed sentence when the datacenters cannot be listed, and still lists the instances', async () => {
      stubGraphQL({
        DbInstances: instancesPage(instanceRows(1, 2)),
        DatacenterOptions: refusedWithCode('INTERNAL', 'a message of the service')
      })
      await renderRoute('/instances')

      await screen.findByRole('table', { name: 'Instances' })
      expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTERS_FILTER_UNAVAILABLE)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(within(screen.getByLabelText('Datacenter')).getAllByRole('option')).toHaveLength(1)
    })

    it('shows no alert while the datacenters are still loading or fine', async () => {
      await open()

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('searching', () => {
    it('sends the trimmed term from the first row, and shows everything again for an empty one', async () => {
      const { stub } = await open({
        DbInstances: [
          instancesPage(instanceRows(1, 25), 60),
          instancesPage(instanceRows(1, 1)),
          instancesPage(instanceRows(1, 25), 60)
        ]
      })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fill('Search instances', '  main  ')
      press('Search instances now')
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toStrictEqual({ ...FIRST_PAGE, search: 'main' })

      fill('Search instances', '   ')
      press('Search instances now')
      await waitForCalls(stub.calls, 4)
      expect(listCalls(stub.calls)[3]?.variables).toStrictEqual(FIRST_PAGE)
    })
  })

  describe('sorting', () => {
    it('sorts by name or by created day only, flips on the second click, and says which way it goes', async () => {
      const { stub } = await open()

      expect(header('Name')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Created')).toHaveAttribute('aria-sort', 'none')
      for (const name of ['Engine', 'Topology', 'Datacenter', 'Environments', 'Nodes']) {
        expect(header(name)).not.toHaveAttribute('aria-sort')
        expect(within(header(name)).queryByRole('button')).not.toBeInTheDocument()
      }

      fireEvent.click(within(header('Name')).getByRole('button'))
      await waitForCalls(stub.calls, 2)
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ sort: { field: 'NAME', direction: 'DESC' } })

      fireEvent.click(within(header('Created')).getByRole('button'))
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ sort: { field: 'CREATED_AT', direction: 'ASC' } })
      expect(header('Created')).toHaveAttribute('aria-sort', 'ascending')
      expect(header('Name')).toHaveAttribute('aria-sort', 'none')
    })

    it('goes back to the first page when the sort changes', async () => {
      const { stub } = await open({ DbInstances: instancesPage(instanceRows(1, 25), 60) })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)
      fireEvent.click(within(header('Name')).getByRole('button'))
      await waitForCalls(stub.calls, 3)

      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0 })
    })
  })

  describe('paging', () => {
    it('walks the pages, 25 rows each, and stops at the ends', async () => {
      const { stub } = await open({
        DbInstances: [
          instancesPage(instanceRows(1, 25), 60),
          instancesPage(instanceRows(26, 25), 60),
          instancesPage(instanceRows(51, 10), 60),
          instancesPage(instanceRows(26, 25), 60)
        ]
      })

      expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Previous page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[1]?.variables).toMatchObject({ offset: 25, limit: 25 })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      expect(await screen.findByText('51–60 of 60')).toBeInTheDocument()
      expectOff(screen.getByRole('button', { name: 'Next page' }))

      fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
      expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
      expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ offset: 25 })
    })

    it('goes back to the first page when a filter changes', async () => {
      const { stub } = await open({ DbInstances: instancesPage(instanceRows(1, 25), 60) })
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 2)

      fireEvent.change(screen.getByLabelText('Engine'), { target: { value: 'REDIS' } })
      await waitForCalls(stub.calls, 3)
      expect(listCalls(stub.calls)[2]?.variables).toMatchObject({ offset: 0, engine: 'REDIS' })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 4)
      fireEvent.change(screen.getByLabelText('Environment'), { target: { value: 'STAGING' } })
      await waitForCalls(stub.calls, 5)
      expect(listCalls(stub.calls)[4]?.variables).toMatchObject({ offset: 0 })

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await waitForCalls(stub.calls, 6)
      fireEvent.change(screen.getByLabelText('Datacenter'), { target: { value: 'dc-1' } })
      await waitForCalls(stub.calls, 7)
      expect(listCalls(stub.calls)[6]?.variables).toMatchObject({ offset: 0 })
    })
  })
})
