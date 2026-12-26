import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'

import { datacenterDetail, datacentersPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { instance, instanceRows, instancesPage } from '../helpers/instances'
import { listTable } from '../helpers/listTable'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'
import { pressHeader, sortableColumns } from '../helpers/sorting'

const { listCalls, table, names, waitForCalls } = listTable('Instances', 'DbInstances')

/** What the section asks for when nothing is chosen. */
const FIRST_PAGE = { idDatacenter: 'dc-1', sort: [], limit: 25, offset: 0 }

/** The page of `dc-1`, with two instances unless `replies` says otherwise. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    Datacenter: datacenterDetail(1),
    Servers: serversPage([]),
    DbInstances: instancesPage(instanceRows(1, 2)),
    ...replies
  })
  const rendered = await renderRoute('/datacenters/dc-1')
  await screen.findByRole('region', { name: 'Instances' })

  return { stub, ...rendered }
}

const section = () => within(screen.getByRole('region', { name: 'Instances' }))
const findTable = () => section().findByRole('table', { name: 'Instances' })

describe('the instances of a datacenter', () => {
  it('asks for the first page of those with a node in it, and lists them with the columns of the instance list', async () => {
    const { stub } = await open()
    await findTable()

    expect(section().getByRole('heading', { level: 2, name: 'Instances' })).toBeInTheDocument()
    expect(names()).toEqual(['Instance 1', 'Instance 2'])
    expect(sortableColumns(table())).toEqual(['Name', 'Engine', 'Topology', 'Datacenter', 'Environments', 'Nodes', 'Created'])
    expect(section().getByRole('link', { name: 'Instance 2' })).toHaveAttribute('href', '/instances/ins-2')
    expect(section().queryByText('Loading the instances…')).not.toBeInTheDocument()
    expect(section().queryByText('No instances here yet.')).not.toBeInTheDocument()
    expect(listCalls(stub.calls)).toHaveLength(1)
    expect(listCalls(stub.calls)[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(listCalls(stub.calls)[0]?.variables).toStrictEqual(FIRST_PAGE)
  })

  it('says it is loading until they are read', async () => {
    await open({ DbInstances: { pending: true } })

    expect(section().getByText('Loading the instances…')).toBeInTheDocument()
    expect(section().queryByRole('table')).not.toBeInTheDocument()
  })

  it('says there are none', async () => {
    await open({ DbInstances: instancesPage([]) })

    expect(await section().findByText('No instances here yet.')).toBeInTheDocument()
    expect(section().queryByText('Loading the instances…')).not.toBeInTheDocument()
  })

  it('says they could not be read, and asks again', async () => {
    await open({ DbInstances: [refusedWithCode('INTERNAL', 'a message of the service'), instancesPage(instanceRows(1, 2))] })

    // A toast, and a line where the table would be.
    expect(await screen.findByRole('alert')).toHaveTextContent(INSTANCES_LOAD_UNAVAILABLE)
    expect(section().getByText(INSTANCES_LOAD_UNAVAILABLE)).toBeInTheDocument()
    expect(section().queryByText('Loading the instances…')).not.toBeInTheDocument()
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()

    press('Try again')

    await findTable()
    expect(section().queryByText(INSTANCES_LOAD_UNAVAILABLE)).not.toBeInTheDocument()
    // The toast goes with the line, a moment after the rows are drawn.
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('asks the service for the order, the filter and the page chosen', async () => {
    const { stub } = await open({ DbInstances: instancesPage(instanceRows(1, 25), 60) })
    await findTable()

    fireEvent.click(section().getByRole('button', { name: 'Next page' }))
    await waitForCalls(stub.calls, 2)
    expect(listCalls(stub.calls)[1]?.variables).toStrictEqual({ ...FIRST_PAGE, offset: 25 })

    await findTable()
    pressHeader(table(), 'Name')
    await waitForCalls(stub.calls, 3)
    expect(listCalls(stub.calls)[2]?.variables).toStrictEqual({ ...FIRST_PAGE, sort: [{ field: 'NAME', direction: 'ASC' }] })

    await findTable()
    fill('Filter Datacenter', 'rack')
    await waitForCalls(stub.calls, 4)
    expect(listCalls(stub.calls)[3]?.variables).toMatchObject({ idDatacenter: 'dc-1', filter: { datacenter: 'rack' } })
  })

  it('asks the service again each time the page is opened', async () => {
    const { stub, router } = await open({ Datacenters: datacentersPage([]) })
    await findTable()

    fireEvent.click(screen.getByRole('link', { name: 'Datacenters' }))
    await screen.findByRole('table', { name: 'Datacenters' })
    await router.navigate({ to: '/datacenters/$id', params: { id: 'dc-1' } })

    await waitForCalls(stub.calls, 2)
  })

  it('leads to another datacenter of an instance, carrying nothing typed to it', async () => {
    const nodes = [
      { id: 'a', idDatacenter: 'dc-1', datacenterName: 'Hetzner FSN1' },
      { id: 'b', idDatacenter: 'dc-2', datacenterName: 'Home rack' }
    ]
    const { stub, router } = await open({
      Datacenter: [datacenterDetail(1), datacenterDetail(2)],
      DbInstances: instancesPage([instance(1, { nodes })])
    })
    await findTable()
    // The servers above have a name filter too.
    fireEvent.change(within(table()).getByLabelText('Filter Name'), { target: { value: 'main' } })

    fireEvent.click(section().getByRole('link', { name: 'Home rack' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Datacenter 2' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/datacenters/dc-2')
    await findTable()
    expect(within(table()).getByLabelText('Filter Name')).toHaveValue('')
    await waitFor(() => {
      expect(listCalls(stub.calls).at(-1)?.variables).toStrictEqual({ ...FIRST_PAGE, idDatacenter: 'dc-2' })
    })
  })
})
