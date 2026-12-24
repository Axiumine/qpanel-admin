import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { datacenterOptionsPage } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { stubGraphQL } from '../helpers/graphql'
import { instanceDetail } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'

const DATACENTERS = datacenterOptionsPage([{ id: 'dc-1', name: 'Hetzner FSN1' }])

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const box = () => screen.getByRole('checkbox', { name: 'MySQL partial revokes' })
const noBox = () => {
  expect(screen.queryByRole('checkbox', { name: 'MySQL partial revokes' })).not.toBeInTheDocument()
}
const rows = () => screen.queryAllByRole('group', { name: /^Parameter \d+$/u })
const addParam = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
}

const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ DatacenterOptions: DATACENTERS, NodeServers: serversPage([]), ...replies })
  await renderRoute('/instances/new')
  await screen.findByLabelText('Name')

  return { stub }
}

const openEdit = async (overrides: Record<string, unknown>, replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    DbInstance: instanceDetail(1, overrides),
    DatacenterOptions: DATACENTERS,
    NodeServers: serversPage([]),
    ...replies
  })
  await renderRoute('/instances/ins-1/edit')
  await screen.findByLabelText('Name')

  return { stub }
}

describe('the partial revokes box of a MySQL instance', () => {
  it('is offered for MySQL alone, unticked, and says what it is for', async () => {
    await openNew()

    for (const engine of ['MONGODB', 'POSTGRES', 'REDIS']) {
      choose('Engine', engine)
      noBox()
    }
    choose('Engine', 'MYSQL')

    expect(box()).not.toBeChecked()
    expect(screen.getByText(/^Tick it when the server runs with partial_revokes on/u)).toBeInTheDocument()
    expect(rows()).toEqual([])
  })

  it('adds the parameter as a Yes, leaves the focus on the box, and takes the row away again when unticked', async () => {
    await openNew()
    choose('Engine', 'MYSQL')
    box().focus()

    fireEvent.click(box())

    expect(box()).toBeChecked()
    expect(box()).toHaveFocus()
    expect(rows()).toHaveLength(1)
    expect(screen.getByLabelText('Parameter 1 key')).toHaveValue('partialRevokes')
    expect(screen.getByLabelText('Parameter 1 type')).toHaveValue('boolean')
    expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('true')

    fireEvent.click(box())

    expect(box()).not.toBeChecked()
    expect(rows()).toEqual([])
  })

  it('is ticked only by the key with the boolean Yes, however the row came to say so', async () => {
    await openNew()
    choose('Engine', 'MYSQL')
    addParam()

    fill('Parameter 1 key', ' partialRevokes ')
    fill('Parameter 1 value', 'true')
    expect(box()).not.toBeChecked()

    choose('Parameter 1 type', 'boolean')
    expect(box()).not.toBeChecked()

    choose('Parameter 1 value', 'true')
    await waitFor(() => {
      expect(box()).toBeChecked()
    })

    fill('Parameter 1 key', 'other')
    await waitFor(() => {
      expect(box()).not.toBeChecked()
    })
  })

  it('turns the row that already holds the key into the Yes, and adds no second one', async () => {
    await openNew()
    choose('Engine', 'MYSQL')
    addParam()
    addParam()
    fill('Parameter 1 key', 'connectTimeout')
    fill('Parameter 2 key', 'partialRevokes')
    fill('Parameter 2 value', 'on')

    fireEvent.click(box())

    expect(box()).toBeChecked()
    expect(rows()).toHaveLength(2)
    expect(screen.getByLabelText('Parameter 2 key')).toHaveValue('partialRevokes')
    expect(screen.getByLabelText('Parameter 2 type')).toHaveValue('boolean')
    expect(screen.getByLabelText('Parameter 2 value')).toHaveValue('true')
    expect(screen.getByLabelText('Parameter 1 key')).toHaveValue('connectTimeout')

    fireEvent.click(box())

    expect(rows()).toHaveLength(1)
    expect(screen.getByLabelText('Parameter 1 key')).toHaveValue('connectTimeout')
  })

  it('is ticked for a saved instance that has it, and is saved as the boolean true', async () => {
    const { stub } = await openEdit(
      { engine: 'MYSQL', params: { partialRevokes: true } },
      { UpdateDbInstance: { data: { updateDbInstance: { id: 'ins-1' } } } }
    )
    expect(box()).toBeChecked()

    press('Save instance')

    await waitFor(() => {
      expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbInstance')
    })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDbInstance')?.variables).toMatchObject({
      input: { params: { partialRevokes: true } }
    })
  })
})

describe('the warning of a Redis instance that moves to a cluster', () => {
  const database = (number: number, name: string) => ({ id: `adb-${String(number)}`, name })
  const warning = () => screen.queryByText(/^A Redis Cluster has database 0 only\./u)
  const redis = (names: readonly string[], overrides: Record<string, unknown> = {}) => ({
    engine: 'REDIS',
    topology: 'STANDALONE',
    appDatabases: names.map((name, index) => database(index + 1, name)),
    ...overrides
  })

  it('names the indexes other than 0, in number order, as soon as Cluster is chosen, and not before', async () => {
    await openEdit(redis(['10', '0', '2']))
    expect(warning()).not.toBeInTheDocument()

    choose('Topology', 'CLUSTER')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'A Redis Cluster has database 0 only. This instance has databases under other indexes (2, 10): they cannot be used once it is a cluster.'
    )

    choose('Topology', 'STANDALONE')
    expect(warning()).not.toBeInTheDocument()
  })

  it.each([
    ['has database 0 only', redis(['0'])],
    ['has no database', redis([])],
    ['is a cluster already', redis(['0', '3'], { topology: 'CLUSTER' })]
  ])('says nothing when the instance %s', async (_label, overrides) => {
    await openEdit(overrides)

    choose('Topology', 'CLUSTER')

    expect(warning()).not.toBeInTheDocument()
  })

  it.each([
    ['MONGODB', 'SHARDED'],
    ['POSTGRES', 'CLUSTER'],
    ['MYSQL', 'CLUSTER']
  ])('says nothing for %s', async (engine, topology) => {
    await openEdit({ engine, topology: 'STANDALONE', appDatabases: [database(1, 'shop')] })

    choose('Topology', topology)

    expect(screen.getByLabelText('Topology')).toHaveValue(topology)
    expect(warning()).not.toBeInTheDocument()
  })

  it('says nothing for a new instance, which has no database yet', async () => {
    await openNew()
    choose('Engine', 'REDIS')

    choose('Topology', 'CLUSTER')

    expect(warning()).not.toBeInTheDocument()
  })
})
