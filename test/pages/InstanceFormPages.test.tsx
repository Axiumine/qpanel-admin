import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@/components/ui/icons'
import { DATACENTER_OPTIONS_UNAVAILABLE } from '@/datacenters/messages'
import {
  INSTANCE_GONE,
  INSTANCE_LOAD_UNAVAILABLE,
  INSTANCE_NAME_TAKEN,
  INSTANCE_REFUSED,
  INSTANCE_SAVE_UNAVAILABLE
} from '@/instances/messages'
import { SERVER_OPTIONS_UNAVAILABLE } from '@/servers/messages'

import { datacenterOptionsPage } from '../helpers/datacenters'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import {
  expectFormCross,
  expectIconButton,
  expectOff,
  expectOn,
  expectSaveButton,
  expectSaveOff,
  expectSaveOn
} from '../helpers/icons'
import { instanceDetail, node } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { serverRow, serversPage } from '../helpers/servers'
import { findErrorToast } from '../helpers/toasts'

const DATACENTERS = datacenterOptionsPage([
  { id: 'dc-1', name: 'Hetzner FSN1' },
  { id: 'dc-2', name: 'Home rack' }
])

const SERVERS = serversPage([serverRow(1, { name: 'web-1', privateIpv4: ['10.0.0.1'] }), serverRow(2, { name: 'web-2' })])

const created = { data: { createDbInstance: { id: 'ins-9' } } }
const updated = { data: { updateDbInstance: { id: 'ins-1' } } }

/** The card of a node, by its title. */
const card = (number: number) => within(screen.getByRole('group', { name: `Node ${String(number)}` }))

/** A field of a node's card: the card's title says which node, the field's label does not. */
const nodeField = (number: number, label: string) => card(number).getByLabelText(label)

/** A field by its label on the page, or the field itself. */
const control = (field: string | HTMLElement) => (typeof field === 'string' ? screen.getByLabelText(field) : field)

const choose = (field: string | HTMLElement, value: string) => {
  fireEvent.change(control(field), { target: { value } })
}

const optionsOf = (field: string | HTMLElement) =>
  within(control(field))
    .getAllByRole('option')
    .map((option) => option.textContent)

/** Chooses the server of a node, once the servers of its datacenter are listed. */
const chooseServer = async (number: number, id = 'srv-1') => {
  await waitFor(() => {
    expect(optionsOf(nodeField(number, 'Host'))).toContain('web-1')
  })
  choose(nodeField(number, 'Host'), id)
}

/**
 * Fills a node, the first one being the one the form starts with: its datacenter, the server `web-1` there and what it listens on.
 * A role is a value of the layout's list: give one only where it is.
 */
const fillNode = async (number: number, datacenter: string, host: string, port: string, role = '') => {
  choose(nodeField(number, 'Datacenter'), datacenter)
  await chooseServer(number)
  choose(nodeField(number, 'IP'), host)
  choose(nodeField(number, 'Port'), port)
  if (role !== '') choose(nodeField(number, 'Role'), role)
}

/** The operations asked for, the lists of the servers of a node's datacenter aside. */
const asked = (stub: ReturnType<typeof stubGraphQL>) =>
  stub.calls.map((call) => call.operationName).filter((name) => name !== 'NodeServers')

const noRoleChoice = (number: number) => {
  expect(card(number).queryByLabelText('Role')).not.toBeInTheDocument()
}

/** What the last request of this operation sent as its input. */
const sentInput = (stub: ReturnType<typeof stubGraphQL>, operationName = 'CreateDbInstance') =>
  stub.calls.filter((call) => call.operationName === operationName).at(-1)?.variables.input as {
    readonly topology: string
    readonly replicaSetName: string | null
    readonly srvHost: string | null
    readonly nodes: readonly { readonly nodeRole: string | null }[]
  }

const ENVIRONMENT_NAMES = ['Development', 'Testing', 'Staging', 'Production']

/** The labels of the environments that are ticked, in the order of the form. */
const ticked = () => ENVIRONMENT_NAMES.filter((name) => (screen.getByLabelText(name) as HTMLInputElement).checked)

/** The new instance form, shown, with the datacenters in. */
const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ DatacenterOptions: DATACENTERS, NodeServers: SERVERS, ...replies })
  const rendered = await renderRoute('/instances/new')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

/** A valid PostgreSQL form, ready to be sent: it serves production. */
const fillValid = async () => {
  fill('Name', 'Main database')
  tick('Production')
  await fillNode(1, 'dc-1', 'db1.example.test', '5432')
}

describe('the new instance page', () => {
  it('shows the empty form, inside the shell, and asks for the datacenters only', async () => {
    const { stub } = await openNew()

    expect(screen.getByRole('heading', { level: 1, name: 'New instance' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Instances' })).toHaveClass('font-semibold')
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(screen.getByLabelText('Engine')).toHaveValue('POSTGRES')
    expect(screen.getByLabelText('Version')).toHaveValue('')
    expect(screen.getByLabelText('Topology')).toHaveValue('STANDALONE')
    expect(screen.getByRole('group', { name: 'Environments' })).toHaveAccessibleDescription(
      'Choose every environment the instance serves.'
    )
    expect(ticked()).toEqual([])
    noRoleChoice(1)
    expect(screen.getByLabelText('Uses TLS')).not.toBeChecked()
    expect(screen.queryByLabelText('SRV host')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Master name')).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Node 1' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Node 2' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /Parameter/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel instance form' })).toHaveAttribute('href', '/instances')
    expectSaveOn(screen.getByRole('button', { name: 'Save new instance' }))
    // The page is for typing: the first field has the focus.
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0])
    expectSaveButton(screen.getByRole('button', { name: 'Save new instance' }), 'Save new instance')
    expectFormCross(screen.getByRole('link', { name: 'Cancel instance form' }), 'Cancel instance form')
    // The form starts standalone, which has one node.
    expect(screen.queryByRole('button', { name: 'Add node' })).not.toBeInTheDocument()
    expectIconButton(screen.getByRole('button', { name: 'Move node 1 up' }), 'Move node up', IconArrowUp)
    expectIconButton(screen.getByRole('button', { name: 'Move node 1 down' }), 'Move node down', IconArrowDown)
    expectIconButton(screen.getByRole('button', { name: 'Add parameter' }), 'Add parameter', IconPlus)
    expect(asked(stub)).toEqual(['DatacenterOptions'])
    expect(stub.calls[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
  })

  it('puts the TLS switch beside the environments', async () => {
    await openNew()
    const row = screen.getByRole('group', { name: 'Environments' }).parentElement

    expect(row).toHaveClass('col-span-full', 'flex', 'flex-wrap', 'items-start', 'gap-x-8', 'gap-y-4')
    expect(screen.getByLabelText('Uses TLS').closest('label')?.parentElement).toBe(row)
  })

  it('puts the button that adds a parameter on the line of the title', async () => {
    await openNew()
    const title = screen.getByRole('heading', { level: 2, name: 'Parameters' })

    expect(title.parentElement).toHaveClass('flex', 'items-center', 'justify-between', 'gap-2')
    expect(title.nextElementSibling).toBe(screen.getByRole('button', { name: 'Add parameter' }))
  })

  it('offers the engines, the environments and the topologies of the engine', async () => {
    await openNew()

    expect(optionsOf('Engine')).toEqual(['MongoDB', 'Redis', 'PostgreSQL', 'MySQL', 'Neo4j', 'Qdrant'])
    expect(
      within(screen.getByRole('group', { name: 'Environments' }))
        .getAllByRole('switch')
        .map((box) => box.closest('label')?.textContent)
    ).toEqual(ENVIRONMENT_NAMES)
    expect(optionsOf('Topology')).toEqual(['Standalone', 'Primary with standbys', 'High-availability cluster'])
    expect(optionsOf(nodeField(1, 'Datacenter'))).toEqual(['Choose a datacenter', 'Hetzner FSN1', 'Home rack'])
  })

  describe('the datacenters of the nodes', () => {
    it('says it is loading until the datacenters are in, and shows no form', async () => {
      stubGraphQL({ DatacenterOptions: { pending: true } })
      await renderRoute('/instances/new')

      expect(await screen.findByRole('status')).toHaveTextContent('Loading the datacenters…')
      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    })

    it('says a fixed sentence when they cannot be listed, and shows no form', async () => {
      stubGraphQL({ DatacenterOptions: refusedWithCode('INTERNAL', 'a message of the service') })
      await renderRoute('/instances/new')

      expect(await screen.findByRole('alert')).toHaveTextContent(DATACENTER_OPTIONS_UNAVAILABLE)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
      expect(screen.queryByText('Loading the datacenters…')).not.toBeInTheDocument()
    })

    it('says how many are listed when there are more than the list holds', async () => {
      await openNew({ DatacenterOptions: datacenterOptionsPage([{ id: 'dc-1', name: 'Hetzner FSN1' }], 150) })

      expect(nodeField(1, 'Datacenter')).toHaveAccessibleDescription('Only the first 1 of 150 are listed.')
    })

    it('says nothing when they are all listed', async () => {
      await openNew()

      expect(nodeField(1, 'Datacenter')).not.toHaveAccessibleDescription()
    })
  })

  describe('the engine and the topology', () => {
    it.each([
      ['MONGODB', ['Standalone', 'Replica set', 'Sharded cluster'], ['STANDALONE', 'REPLICA_SET', 'SHARDED']],
      [
        'REDIS',
        ['Standalone', 'Master with replicas', 'Sentinel', 'Redis Cluster'],
        ['STANDALONE', 'REPLICA_SET', 'SENTINEL', 'CLUSTER']
      ],
      [
        'POSTGRES',
        ['Standalone', 'Primary with standbys', 'High-availability cluster'],
        ['STANDALONE', 'REPLICA_SET', 'CLUSTER']
      ],
      [
        'MYSQL',
        ['Standalone', 'Source with replicas', 'Cluster (InnoDB, Galera, NDB)'],
        ['STANDALONE', 'REPLICA_SET', 'CLUSTER']
      ]
    ])('lists for %s only the topologies it has, by its own names', async (engine, labels, values) => {
      await openNew()

      choose('Engine', engine)

      await waitFor(() => {
        expect(optionsOf('Topology')).toEqual(labels)
      })
      expect(
        within(screen.getByLabelText('Topology'))
          .getAllByRole('option')
          .map((option) => (option as HTMLOptionElement).value)
      ).toEqual(values)
    })

    it('puts the topology back on standalone when the new engine does not have it', async () => {
      await openNew()
      choose('Engine', 'MONGODB')
      choose('Topology', 'SHARDED')

      choose('Engine', 'POSTGRES')

      await waitFor(() => {
        expect(screen.getByLabelText('Topology')).toHaveValue('STANDALONE')
      })
    })

    it('sends standalone, not the topology the old engine had, when the engine was changed', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'CLUSTER')

      choose('Engine', 'MONGODB')
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { engine: 'MONGODB', topology: 'STANDALONE' }
      })
    })

    it('keeps the topology when the new engine has it too, and sends it', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'CLUSTER')

      choose('Engine', 'REDIS')

      await waitFor(() => {
        expect(optionsOf('Topology')).toContain('Redis Cluster')
      })
      expect(screen.getByLabelText('Topology')).toHaveValue('CLUSTER')
      press('Save new instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub)).toMatchObject({ engine: 'REDIS', topology: 'CLUSTER' })
    })

    it.each([
      ['MONGODB', 'REPLICA_SET', 'Replica set name', 'Optional. The name of the MongoDB replica set.'],
      ['REDIS', 'SENTINEL', 'Master name', 'Optional. The name the Sentinels know the master by; mymaster is used when empty.']
    ])('asks for the name of %s %s as "%s", and sends it', async (engine, topology, label, hint) => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Engine', engine)
      choose('Topology', topology)

      expect(await screen.findByLabelText(label)).toHaveAccessibleDescription(hint)
      fill(label, ' main ')
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub)).toMatchObject({ topology, replicaSetName: 'main' })
    })

    it.each([
      ['MONGODB', 'STANDALONE'],
      ['MONGODB', 'SHARDED'],
      ['REDIS', 'STANDALONE'],
      ['REDIS', 'REPLICA_SET'],
      ['REDIS', 'CLUSTER'],
      ['POSTGRES', 'REPLICA_SET'],
      ['POSTGRES', 'CLUSTER'],
      ['MYSQL', 'REPLICA_SET'],
      ['MYSQL', 'CLUSTER']
    ])('asks %s %s for no name', async (engine, topology) => {
      await openNew()

      choose('Engine', engine)
      choose('Topology', topology)

      await waitFor(() => {
        expect(screen.getByLabelText('Topology')).toHaveValue(topology)
      })
      expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Master name')).not.toBeInTheDocument()
    })

    it('says beside the master name that it is too long', async () => {
      await openNew()
      await fillValid()
      choose('Engine', 'REDIS')
      choose('Topology', 'SENTINEL')

      fill('Master name', 'm'.repeat(101))
      press('Save new instance')

      expect(await screen.findByText('The master name is at most 100 characters.')).toBeInTheDocument()
      expect(screen.getByLabelText('Master name')).toBeInvalid()
    })

    it('forgets the name when the engine changes, so that one engine never gets the name of another', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Engine', 'MONGODB')
      choose('Topology', 'REPLICA_SET')
      fill('Replica set name', 'rs0')

      choose('Engine', 'REDIS')
      choose('Topology', 'SENTINEL')

      expect(await screen.findByLabelText('Master name')).toHaveValue('')
      press('Save new instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub)).toMatchObject({ topology: 'SENTINEL', replicaSetName: null })
    })

    it('has an SRV host for MongoDB only, in each of its topologies', async () => {
      await openNew()

      choose('Engine', 'MONGODB')
      for (const topology of ['STANDALONE', 'REPLICA_SET', 'SHARDED']) {
        choose('Topology', topology)
        expect(await screen.findByLabelText('SRV host')).toHaveAccessibleDescription(
          'Optional. The SRV record host of a mongodb+srv connection.'
        )
      }

      for (const engine of ['REDIS', 'POSTGRES', 'MYSQL']) {
        choose('Engine', engine)
        await waitFor(() => {
          expect(screen.queryByLabelText('SRV host')).not.toBeInTheDocument()
        })
        choose('Engine', 'MONGODB')
        await screen.findByLabelText('SRV host')
      }
    })

    it.each(['cluster0.example.test', 'cluster0:27017'])(
      'sends no SRV host for another engine, whatever was typed for MongoDB: %s',
      async (typed) => {
        const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
        await fillValid()
        choose('Engine', 'MONGODB')
        fill('SRV host', typed)

        choose('Engine', 'MYSQL')
        press('Save new instance')

        await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
        expect(sentInput(stub)).toMatchObject({ engine: 'MYSQL', srvHost: null })
      }
    )
  })

  describe('the role of a node', () => {
    it.each([
      ['MONGODB', 'REPLICA_SET', ['Data node', 'Arbiter', 'Hidden member', 'Delayed member']],
      ['MONGODB', 'SHARDED', ['mongos router', 'Config server', 'Shard member', 'Arbiter', 'Hidden member', 'Delayed member']],
      ['POSTGRES', 'REPLICA_SET', ['Primary', 'Standby', 'Proxy']],
      ['POSTGRES', 'CLUSTER', ['Data node', 'Witness', 'Proxy']],
      ['MYSQL', 'REPLICA_SET', ['Source', 'Replica', 'Router']],
      ['MYSQL', 'CLUSTER', ['Data node', 'Arbitrator', 'Router']],
      ['REDIS', 'REPLICA_SET', ['Master', 'Replica']],
      ['REDIS', 'SENTINEL', ['Data node', 'Sentinel']]
    ])('is a choice among the roles of %s %s, or none, on every node', async (engine, topology, roles) => {
      await openNew()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      expect(nodeField(2, 'Datacenter')).toHaveFocus()

      choose('Engine', engine)
      choose('Topology', topology)

      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toEqual(['No role', ...roles])
      })
      expect(optionsOf(nodeField(2, 'Role'))).toEqual(['No role', ...roles])
      expect(nodeField(1, 'Role').tagName).toBe('SELECT')
      expect(nodeField(1, 'Role')).toHaveValue('')
      expect(nodeField(2, 'Role')).toHaveValue('')
      expect(nodeField(1, 'Role')).toHaveAccessibleDescription('Optional. What this server does.')
    })

    it.each([
      ['MONGODB', 'STANDALONE'],
      ['POSTGRES', 'STANDALONE'],
      ['MYSQL', 'STANDALONE'],
      ['REDIS', 'STANDALONE'],
      ['REDIS', 'CLUSTER']
    ])('is not asked of %s %s, which has none to offer', async (engine, topology) => {
      await openNew()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))

      choose('Engine', engine)
      choose('Topology', topology)

      await waitFor(() => {
        expect(screen.getByLabelText('Topology')).toHaveValue(topology)
      })
      noRoleChoice(1)
      noRoleChoice(2)
    })

    it('is sent as the value of the choice', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Engine', 'MONGODB')
      choose('Topology', 'SHARDED')
      choose(nodeField(1, 'Role'), 'mongos')

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes.map((sent) => sent.nodeRole)).toEqual(['mongos'])
    })

    it('is cleared on every node when the engine changes, even one both engines have', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'REPLICA_SET')
      choose(nodeField(1, 'Role'), 'replica')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(2, 'dc-2', 'db2.example.test', '5433', 'primary')

      choose('Engine', 'MYSQL')

      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toContain('Source')
      })
      expect(screen.getByLabelText('Topology')).toHaveValue('REPLICA_SET')
      expect(nodeField(1, 'Role')).toHaveValue('')
      expect(nodeField(2, 'Role')).toHaveValue('')
      press('Save new instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes.map((sent) => sent.nodeRole)).toEqual([null, null])
    })

    it('is cleared by another topology only where that one does not offer it', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'REPLICA_SET')
      choose(nodeField(1, 'Role'), 'primary')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(2, 'dc-2', 'db2.example.test', '5433', 'proxy')

      choose('Topology', 'CLUSTER')

      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toEqual(['No role', 'Data node', 'Witness', 'Proxy'])
      })
      expect(nodeField(1, 'Role')).toHaveValue('')
      expect(nodeField(2, 'Role')).toHaveValue('proxy')
      press('Save new instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes.map((sent) => sent.nodeRole)).toEqual([null, 'proxy'])
    })

    it('is sent as none after a topology with no role, and is not remembered by the next one', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'REPLICA_SET')
      choose(nodeField(1, 'Role'), 'primary')

      choose('Topology', 'STANDALONE')

      await waitFor(() => {
        noRoleChoice(1)
      })
      choose('Topology', 'REPLICA_SET')
      expect(await card(1).findByLabelText('Role')).toHaveValue('')
      choose(nodeField(1, 'Role'), 'replica')
      choose('Topology', 'STANDALONE')
      press('Save new instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes.map((sent) => sent.nodeRole)).toEqual([null])
    })

    it('stays with its node when the node is moved', async () => {
      await openNew()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      choose(nodeField(1, 'Role'), 'primary')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))

      expect(nodeField(1, 'Role')).toHaveValue('')
      expect(nodeField(2, 'Role')).toHaveValue('primary')
    })

    it('stays valid, with its own hint, when another field of its node is refused', async () => {
      await openNew()
      choose('Topology', 'REPLICA_SET')

      press('Save new instance')

      expect(await screen.findByText('Choose the server.')).toBeInTheDocument()
      expect(nodeField(1, 'Role')).toBeValid()
      expect(nodeField(1, 'Role')).toHaveAccessibleDescription('Optional. What this server does.')
    })
  })

  describe('the environments', () => {
    it('are needed: it says so beside the group, sends nothing, and drops the sentence once one is ticked', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fill('Name', 'Main database')
      await fillNode(1, 'dc-1', 'db1.example.test', '5432')

      press('Save new instance')

      expect(await screen.findByRole('alert')).toHaveTextContent('Choose at least one environment.')
      expect(screen.getByRole('group', { name: 'Environments' })).toHaveAccessibleDescription('Choose at least one environment.')
      expect(screen.getByLabelText('Development')).toBeInvalid()
      expect(screen.getByLabelText('Production')).toBeInvalid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])

      tick('Testing')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
      expect(screen.getByLabelText('Testing')).toBeValid()
    })

    it('are asked for again when every tick is taken away', async () => {
      const { stub } = await openNew()
      await fillValid()

      tick('Production')
      press('Save new instance')

      expect(await screen.findByText('Choose at least one environment.')).toBeInTheDocument()
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })

    it('are sent in the order of the form, however they were ticked', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      tick('Staging')
      tick('Development')
      expect(ticked()).toEqual(['Development', 'Staging', 'Production'])

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { environments: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] }
      })
    })
  })

  describe('before anything is sent', () => {
    it('asks for the name, an environment and each field of the node, and sends nothing', async () => {
      const { stub } = await openNew()

      press('Save new instance')

      expect(await screen.findByText('Enter the instance name.')).toBeInTheDocument()
      expect(screen.getByText('Choose at least one environment.')).toBeInTheDocument()
      expect(screen.getByText('Choose the datacenter.')).toBeInTheDocument()
      expect(screen.getByText('Choose the server.')).toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toBeInvalid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })

    it('holds the name to 100 characters, and accepts exactly 100', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()

      fill('Name', 'n'.repeat(101))
      press('Save new instance')
      expect(await screen.findByText('The name is at most 100 characters.')).toBeInTheDocument()
      expect(asked(stub)).toEqual(['DatacenterOptions'])

      fill('Name', 'n'.repeat(100))
      press('Save new instance')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbInstance')
      })
    })

    it.each([
      ['Version', 50, 'Use at most 50 characters.'],
      ['Notes', 10_000, 'Use at most 10000 characters.']
    ])('holds %s to %i characters, and accepts exactly that many', async (label, max, sentence) => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()

      fill(label, 'x'.repeat(max + 1))
      press('Save new instance')
      expect(await screen.findByText(sentence)).toBeInTheDocument()
      expect(asked(stub)).toEqual(['DatacenterOptions'])

      fill(label, 'x'.repeat(max))
      press('Save new instance')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbInstance')
      })
    })

    it.each([
      ['a port', 'db1:5432'],
      ['a scheme', 'http://db1'],
      ['a space', 'db 1'],
      ['a path', 'db1/x']
    ])('refuses a host with %s', async (_label, host) => {
      const { stub } = await openNew()
      await fillValid()

      choose(nodeField(1, 'IP'), host)
      press('Save new instance')

      expect(await screen.findByText('Enter a host name or an IP address, with no port or scheme.')).toBeInTheDocument()
      expect(nodeField(1, 'IP')).toBeInvalid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })

    it.each(['0', '65536', 'abc', '1.5', '-1'])('refuses the port %j', async (port) => {
      await openNew()
      await fillValid()

      choose(nodeField(1, 'Port'), port)
      press('Save new instance')

      expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(nodeField(1, 'Port')).toBeInvalid()
    })

    it('refuses an SRV host that is not a host', async () => {
      await openNew()
      await fillValid()
      choose('Engine', 'MONGODB')

      fill('SRV host', 'cluster0:27017')
      press('Save new instance')

      expect(await screen.findByText('Enter a host name or an IP address, with no port or scheme.')).toBeInTheDocument()
      expect(screen.getByLabelText('SRV host')).toBeInvalid()
    })

    it('names the node that is wrong', async () => {
      await openNew()
      await fillValid()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(2, 'dc-2', 'db2.example.test', '0')

      press('Save new instance')

      expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(nodeField(2, 'Port')).toBeInvalid()
      expect(nodeField(1, 'Port')).toBeValid()
    })
  })

  describe('the nodes', () => {
    it("titles a node's card, with Add IP, its arrows and its trash together at the top right", async () => {
      await openNew()
      const title = screen.getByRole('heading', { level: 3, name: 'Node 1' })
      const buttons = title.nextElementSibling

      expect(title).toHaveClass('font-semibold')
      expect(title.parentElement).toHaveClass('col-span-full', 'flex', 'items-center', 'justify-between', 'gap-2')
      expect(title.parentElement).toBe(screen.getByRole('group', { name: 'Node 1' }).firstElementChild)
      expect(buttons).toHaveClass('flex', 'gap-2')
      const addSlot = card(1).getByRole('button', { name: 'Add IP' }).parentElement
      expect(addSlot).toHaveClass('contents')
      expect([...(buttons?.children ?? [])]).toEqual([
        addSlot,
        ...['Move node 1 up', 'Move node 1 down', 'Remove node 1'].map((name) => screen.getByRole('button', { name }))
      ])
    })

    it('adds a node, empty, at the end, and removes any of them but the last one left', async () => {
      await openNew()
      const remove = (number: number) => screen.getByRole('button', { name: `Remove node ${String(number)}` })

      expectOff(remove(1))
      expectIconButton(remove(1), 'Remove node', IconTrash)

      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      expect(screen.getByRole('group', { name: 'Node 3' })).toBeInTheDocument()
      expect(nodeField(3, 'IP')).toHaveValue('')
      expectOn(remove(1))

      await fillNode(1, 'dc-1', 'one.example.test', '1')
      await fillNode(2, 'dc-2', 'two.example.test', '2')
      await fillNode(3, 'dc-1', 'three.example.test', '3')
      fireEvent.click(remove(2))

      expect(screen.queryByRole('group', { name: 'Node 3' })).not.toBeInTheDocument()
      expect(nodeField(1, 'IP')).toHaveValue('one.example.test')
      expect(nodeField(2, 'IP')).toHaveValue('three.example.test')

      fireEvent.click(remove(2))
      expectOff(remove(1))
    })

    it('moves a node up or down, and cannot move the first one up or the last one down', async () => {
      await openNew()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(1, 'dc-1', 'one.example.test', '1')
      await fillNode(2, 'dc-2', 'two.example.test', '2', 'replica')
      await fillNode(3, 'dc-1', 'three.example.test', '3')
      const hosts = () => [1, 2, 3].map((number) => (nodeField(number, 'IP') as HTMLInputElement).value)

      expectOff(screen.getByRole('button', { name: 'Move node 1 up' }))
      expectOff(screen.getByRole('button', { name: 'Move node 3 down' }))
      expectOn(screen.getByRole('button', { name: 'Move node 1 down' }))
      expectOn(screen.getByRole('button', { name: 'Move node 3 up' }))

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))
      expect(hosts()).toEqual(['two.example.test', 'one.example.test', 'three.example.test'])
      expect(nodeField(1, 'Role')).toHaveValue('replica')
      expect(nodeField(1, 'Datacenter')).toHaveValue('dc-2')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 3 up' }))
      expect(hosts()).toEqual(['two.example.test', 'three.example.test', 'one.example.test'])

      fireEvent.click(screen.getByRole('button', { name: 'Move node 2 down' }))
      expect(hosts()).toEqual(['two.example.test', 'one.example.test', 'three.example.test'])

      fireEvent.click(screen.getByRole('button', { name: 'Move node 2 up' }))
      expect(hosts()).toEqual(['one.example.test', 'two.example.test', 'three.example.test'])
    })
  })

  describe('the node of a standalone instance', () => {
    const SENTENCE = 'A standalone instance has one node: remove the extra ones, or choose another topology.'
    const add = () => screen.queryByRole('button', { name: 'Add node' })
    const nodes = () => screen.getByRole('region', { name: 'Nodes' })
    const saves = (stub: ReturnType<typeof stubGraphQL>) =>
      stub.calls.filter((call) => call.operationName === 'CreateDbInstance')

    it('is the only one offered; another topology is offered more', async () => {
      await openNew()
      expect(add()).not.toBeInTheDocument()

      choose('Topology', 'REPLICA_SET')

      expect(add()).toBeInTheDocument()
    })

    it('keeps the nodes it had when chosen, says they are too many, and is not sent until one is left', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(2, 'dc-2', 'db2.example.test', '5432')
      expect(nodes()).not.toHaveAttribute('data-invalid')
      expect(within(nodes()).queryByRole('alert')).not.toBeInTheDocument()

      choose('Topology', 'STANDALONE')

      expect(within(nodes()).getByRole('alert')).toHaveTextContent(SENTENCE)
      expect(nodes()).toHaveAttribute('data-invalid', '')
      expect(screen.getByRole('group', { name: 'Node 2' })).toBeInTheDocument()
      expect(add()).not.toBeInTheDocument()

      press('Save new instance')
      // The button is held while the form is judged.
      await waitFor(() => {
        expectSaveOn(screen.getByRole('button', { name: 'Save new instance' }))
      })
      fireEvent.click(screen.getByRole('button', { name: 'Remove node 2' }))
      expect(nodes()).not.toHaveAttribute('data-invalid')
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(saves(stub)).toHaveLength(1)
      expect(sentInput(stub).nodes).toHaveLength(1)
    })
  })

  describe('the server of a node', () => {
    const host = () => nodeField(1, 'Host')
    const listed = async (name = 'web-1') => {
      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Host'))).toContain(name)
      })
    }
    const serverQueries = (stub: ReturnType<typeof stubGraphQL>) =>
      stub.calls.filter((call) => call.operationName === 'NodeServers').map((call) => call.variables)

    it('asks for no server until a datacenter is chosen, then lists those of that datacenter', async () => {
      const { stub } = await openNew()

      expect(host()).toHaveAccessibleDescription('Choose a datacenter first.')
      expect(optionsOf(nodeField(1, 'Host'))).toEqual(['Choose a server'])
      expect(serverQueries(stub)).toEqual([])

      choose(nodeField(1, 'Datacenter'), 'dc-2')
      await listed()

      expect(optionsOf(nodeField(1, 'Host'))).toEqual(['Choose a server', 'web-1', 'web-2'])
      expect(serverQueries(stub)).toEqual([{ idDatacenter: 'dc-2' }])
      expect(host()).not.toHaveAccessibleDescription()
    })

    it('forgets the server when the datacenter changes', async () => {
      await openNew()
      await fillValid()
      expect(host()).toHaveValue('srv-1')

      choose(nodeField(1, 'Datacenter'), 'dc-2')
      await listed()

      expect(host()).toHaveValue('')
      press('Save new instance')
      expect(await screen.findByText('Choose the server.')).toBeInTheDocument()
    })

    it("shows in a blank IP and port the server's address and the engine's port, which follows the role", async () => {
      await openNew()
      const address = () => nodeField(1, 'IP')
      const port = () => nodeField(1, 'Port')

      expect(address()).not.toHaveAttribute('placeholder')
      expect(port()).toHaveAttribute('placeholder', '5432')

      choose(nodeField(1, 'Datacenter'), 'dc-1')
      await chooseServer(1)
      expect(address()).toHaveAttribute('placeholder', '10.0.0.1')
      expect(nodeField(1, 'Host')).not.toHaveAccessibleDescription()

      choose('Engine', 'REDIS')
      expect(port()).toHaveAttribute('placeholder', '6379')
      choose('Topology', 'SENTINEL')
      choose(nodeField(1, 'Role'), 'sentinel')
      expect(port()).toHaveAttribute('placeholder', '26379')
    })

    it('says so when the chosen server has no address', async () => {
      await openNew()
      choose(nodeField(1, 'Datacenter'), 'dc-1')

      await chooseServer(1, 'srv-2')

      expect(host()).toHaveAccessibleDescription('This server has no IP address: write one.')
      expect(nodeField(1, 'IP')).not.toHaveAttribute('placeholder')
    })

    const NO_ADDRESS = 'This server has no IP address: write one.'
    const ip = (place = '') => nodeField(1, `IP${place}`)

    /** A valid new instance whose node is on `web-2`, which has no address, with its IPs left blank, sent once. */
    const sendBlankOnBareServer = async () => {
      const opened = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fill('Name', 'Main database')
      tick('Production')
      choose(nodeField(1, 'Datacenter'), 'dc-1')
      await chooseServer(1, 'srv-2')

      press('Save new instance')

      await waitFor(() => {
        expect(ip()).toBeInvalid()
      })

      return opened
    }

    it('does not send a blank IP of a server with no address: it says so on the IP, until one is written', async () => {
      const { stub } = await sendBlankOnBareServer()

      expect(ip()).toHaveAccessibleDescription(NO_ADDRESS)
      expect(nodeField(1, 'Port')).toBeValid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])

      choose(nodeField(1, 'IP'), 'db1.example.test')
      await waitFor(() => {
        expect(ip()).toBeValid()
      })
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes).toEqual([
        { idServer: 'srv-2', addresses: [{ host: 'db1.example.test', port: null }], nodeRole: null }
      ])
    })

    it('says it on each blank IP of the node, and on no written one', async () => {
      const { stub } = await openNew()
      await fillValid()
      choose(nodeField(1, 'Host'), 'srv-2')
      fireEvent.click(card(1).getByRole('button', { name: 'Add IP' }))

      press('Save new instance')

      await waitFor(() => {
        expect(ip(' 2')).toHaveAccessibleDescription(NO_ADDRESS)
      })
      expect(ip()).toBeValid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })

    it('takes it back when another server is chosen, and says it again when the bare one is', async () => {
      await sendBlankOnBareServer()

      choose(nodeField(1, 'Host'), 'srv-1')
      await waitFor(() => {
        expect(ip()).toBeValid()
      })

      choose(nodeField(1, 'Host'), 'srv-2')
      await waitFor(() => {
        expect(ip()).toHaveAccessibleDescription(NO_ADDRESS)
      })
    })

    it('takes it back when the datacenter changes, which leaves no server', async () => {
      await sendBlankOnBareServer()

      choose(nodeField(1, 'Datacenter'), 'dc-2')

      await waitFor(() => {
        expect(ip()).toBeValid()
      })
    })

    it('says so when the datacenter has no server', async () => {
      await openNew({ NodeServers: serversPage([]) })

      choose(nodeField(1, 'Datacenter'), 'dc-1')

      await waitFor(() => {
        expect(host()).toHaveAccessibleDescription('This datacenter has no server: add one on its page first.')
      })
    })

    it('says that the list is loading, and how many are left out of it', async () => {
      await openNew({ NodeServers: { pending: true } })
      choose(nodeField(1, 'Datacenter'), 'dc-1')
      expect(host()).toHaveAccessibleDescription('Loading the servers…')

      cleanup()
      await openNew({ NodeServers: serversPage([serverRow(1, { name: 'web-1' })], 150) })
      choose(nodeField(1, 'Datacenter'), 'dc-1')
      await listed()

      expect(host()).toHaveAccessibleDescription('Only the first 1 of 150 are listed.')
    })

    it('says that the servers could not be loaded', async () => {
      await openNew({ NodeServers: refusedWithCode('INTERNAL_SERVER_ERROR', 'down') })

      choose(nodeField(1, 'Datacenter'), 'dc-1')

      expect(await screen.findByRole('alert')).toHaveTextContent(SERVER_OPTIONS_UNAVAILABLE)
      expect(host()).toHaveAccessibleDescription(SERVER_OPTIONS_UNAVAILABLE)
    })

    it('sends a blank IP and a blank port as none', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose(nodeField(1, 'IP'), ' ')
      choose(nodeField(1, 'Port'), '')

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes).toEqual([{ idServer: 'srv-1', addresses: [{ host: null, port: null }], nodeRole: null }])
    })

    it('takes several IP and port pairs, each removable while there is more than one', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      const add = card(1).getByRole('button', { name: 'Add IP' })

      expect(add).toHaveClass('border-line', 'bg-surface')
      expect(screen.queryByRole('button', { name: 'Remove address 1 of node 1' })).not.toBeInTheDocument()
      fireEvent.click(add)
      choose(nodeField(1, 'IP 2'), '10.0.0.9')
      fireEvent.click(add)
      choose(nodeField(1, 'Port 3'), '6000')
      expectIconButton(screen.getByRole('button', { name: 'Remove address 2 of node 1' }), 'Remove IP and port', IconTrash)
      fireEvent.click(screen.getByRole('button', { name: 'Remove address 1 of node 1' }))
      expect(nodeField(1, 'IP')).toHaveValue('10.0.0.9')
      expect(card(1).queryByLabelText('IP 3')).not.toBeInTheDocument()

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(sentInput(stub).nodes).toMatchObject([
        {
          addresses: [
            { host: '10.0.0.9', port: null },
            { host: null, port: 6000 }
          ]
        }
      ])
    })

    it('says beside the field what is wrong with a pair, and refuses one written twice', async () => {
      const { stub } = await openNew()
      await fillValid()
      fireEvent.click(card(1).getByRole('button', { name: 'Add IP' }))
      choose(nodeField(1, 'Port 2'), '0')

      press('Save new instance')
      expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(nodeField(1, 'Port 2')).toBeInvalid()

      choose(nodeField(1, 'IP 2'), 'db1.example.test')
      choose(nodeField(1, 'Port 2'), '5432')
      press('Save new instance')

      expect(await screen.findByText('This address is listed twice.')).toBeInTheDocument()
      expect(nodeField(1, 'IP 2')).toBeInvalid()
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })

    // Thirty-one rows are added one at a time: each redraws the growing form.
    it('takes at most 32 pairs', async () => {
      await openNew()
      const add = card(1).getByRole('button', { name: 'Add IP' })

      for (let count = 1; count < 31; count += 1) fireEvent.click(add)
      expectOn(add)
      fireEvent.click(add)

      expect(add).toBeDisabled()
      expect(nodeField(1, 'IP 32')).toBeInTheDocument()
    }, 30_000)

    it('keeps the pairs of a node with it when nodes are moved and removed', async () => {
      await openNew()
      choose('Topology', 'REPLICA_SET')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(1, 'dc-1', 'one.example.test', '1')
      await fillNode(2, 'dc-2', 'two.example.test', '2')
      fireEvent.click(card(1).getByRole('button', { name: 'Add IP' }))
      choose(nodeField(1, 'IP 2'), 'one-b.example.test')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))

      expect(nodeField(1, 'IP')).toHaveValue('two.example.test')
      expect(card(1).queryByLabelText('IP 2')).not.toBeInTheDocument()
      expect(nodeField(2, 'IP')).toHaveValue('one.example.test')
      expect(nodeField(2, 'IP 2')).toHaveValue('one-b.example.test')

      fireEvent.click(screen.getByRole('button', { name: 'Remove node 1' }))

      expect(nodeField(1, 'IP')).toHaveValue('one.example.test')
      expect(nodeField(1, 'IP 2')).toHaveValue('one-b.example.test')
      await waitFor(() => {
        expect(nodeField(1, 'Host')).toHaveValue('srv-1')
      })
    })
  })

  describe('the parameters', () => {
    const addParam = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
    }

    it('puts Remove level with the inputs of its row, not with their labels', async () => {
      await openNew()
      addParam()

      const remove = screen.getByRole('button', { name: 'Remove parameter 1' })
      expectIconButton(remove, 'Remove parameter', IconTrash)
      // The row starts its items at the top, and the button sits a label's height below it, whatever is written under a field.
      expect(remove.parentElement).toHaveClass('mt-6')
      expect(remove.parentElement?.parentElement).toHaveClass('items-start')
      expect(remove.parentElement?.parentElement).toContainElement(screen.getByLabelText('Parameter 1 key'))
    })

    it('adds a text parameter, empty, and removes it', async () => {
      await openNew()

      addParam()

      expect(screen.getByRole('group', { name: 'Parameter 1' })).toContainElement(screen.getByLabelText('Parameter 1 key'))
      expect(screen.getByLabelText('Parameter 1 key')).toHaveValue('')
      expect(screen.getByLabelText('Parameter 1 type')).toHaveValue('text')
      expect(optionsOf('Parameter 1 type')).toEqual(['Text', 'Number', 'Yes or no'])
      expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('')

      fireEvent.click(screen.getByRole('button', { name: 'Remove parameter 1' }))
      expect(screen.queryByRole('group', { name: 'Parameter 1' })).not.toBeInTheDocument()
    })

    it('shows a yes-or-no choice for a boolean, starting on No, and a text field again for the other types', async () => {
      await openNew()
      addParam()

      choose('Parameter 1 type', 'boolean')

      await waitFor(() => {
        expect(optionsOf('Parameter 1 value')).toEqual(['No', 'Yes'])
      })
      expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('false')

      choose('Parameter 1 type', 'number')
      await waitFor(() => {
        expect(screen.getByLabelText('Parameter 1 value').tagName).toBe('INPUT')
      })
      expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('')
    })

    it('clears the value when the type changes', async () => {
      await openNew()
      addParam()
      fill('Parameter 1 value', 'typed')

      choose('Parameter 1 type', 'number')

      await waitFor(() => {
        expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('')
      })
    })

    it('says why a key is refused, beside the row, and then why a number is', async () => {
      await openNew()
      await fillValid()
      addParam()
      fill('Parameter 1 key', '1bad')
      choose('Parameter 1 type', 'number')
      fill('Parameter 1 value', 'abc')

      press('Save new instance')

      expect(
        await screen.findByText('A key starts with a letter and has up to 64 letters, digits or underscores.')
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 1 key')).toBeInvalid()

      fill('Parameter 1 key', 'good')
      press('Save new instance')

      expect(await screen.findByText('Enter a number.')).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 1 value')).toBeInvalid()
      expect(screen.getByLabelText('Parameter 1 key')).toBeValid()
    })

    it('says a key is used twice, beside the second', async () => {
      await openNew()
      await fillValid()
      addParam()
      addParam()
      fill('Parameter 1 key', 'same')
      fill('Parameter 2 key', 'same')

      press('Save new instance')

      expect(await screen.findByText('This key is used twice.')).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 2 key')).toBeInvalid()
      expect(screen.getByLabelText('Parameter 1 key')).toBeValid()
    })

    it('says the parameters are too large as one sentence of their own, and sends nothing', async () => {
      const { stub } = await openNew()
      await fillValid()
      addParam()
      fill('Parameter 1 key', 'big')
      fill('Parameter 1 value', 'x'.repeat(5000))

      const parameters = screen.getByRole('region', { name: 'Parameters' })
      expect(parameters).not.toHaveAttribute('data-invalid')

      press('Save new instance')

      expect(await screen.findByRole('alert')).toHaveTextContent('The parameters are at most 4096 bytes as JSON.')
      expect(parameters).toHaveAttribute('data-invalid', '')
      expect(asked(stub)).toEqual(['DatacenterOptions'])
    })
  })

  describe('saving', () => {
    it('sends the instance as the service takes it, then shows the page of the new instance', async () => {
      const { stub, router } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })

      fill('Name', '  Main database  ')
      choose('Engine', 'MONGODB')
      fill('Version', ' 8.0 ')
      choose('Topology', 'REPLICA_SET')
      fill('Replica set name', ' rs0 ')
      tick('Staging')
      tick('Production')
      tick('Uses TLS')
      fill('SRV host', ' Cluster0.Example.test ')
      fill('Notes', ' a note ')
      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toContain('Data node')
      })
      await fillNode(1, 'dc-1', ' DB1.Example.test ', ' 27017 ', 'data')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      await fillNode(2, 'dc-2', '10.0.0.2', '27018')
      fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
      fill('Parameter 1 key', 'retryWrites')
      choose('Parameter 1 type', 'boolean')
      await screen.findByRole('option', { name: 'Yes' })
      choose('Parameter 1 value', 'true')
      fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
      fill('Parameter 2 key', 'maxPoolSize')
      choose('Parameter 2 type', 'number')
      fill('Parameter 2 value', '20')
      fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
      fill('Parameter 3 key', 'appName')
      fill('Parameter 3 value', ' text kept ')
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(router.state.location.pathname).toBe('/instances/ins-9')
      const call = stub.calls.find((candidate) => candidate.operationName === 'CreateDbInstance')
      expect(call).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
      expect(call?.variables).toStrictEqual({
        input: {
          engine: 'MONGODB',
          name: 'Main database',
          version: '8.0',
          topology: 'REPLICA_SET',
          replicaSetName: 'rs0',
          environments: ['STAGING', 'PRODUCTION'],
          tls: true,
          srvHost: 'cluster0.example.test',
          params: { retryWrites: true, maxPoolSize: 20, appName: ' text kept ' },
          notes: 'a note',
          nodes: [
            { idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 27_017 }], nodeRole: 'data' },
            { idServer: 'srv-1', addresses: [{ host: '10.0.0.2', port: 27_018 }], nodeRole: null }
          ]
        }
      })
    })

    it('says "none" with a null for what is left blank', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toStrictEqual({
        input: {
          engine: 'POSTGRES',
          name: 'Main database',
          version: null,
          topology: 'STANDALONE',
          replicaSetName: null,
          environments: ['PRODUCTION'],
          tls: false,
          srvHost: null,
          params: {},
          notes: null,
          nodes: [{ idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 5432 }], nodeRole: null }]
        }
      })
    })

    it('drops the replica set name typed for a topology that no longer has one', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      await fillValid()
      choose('Engine', 'MONGODB')
      choose('Topology', 'REPLICA_SET')
      fill('Replica set name', 'rs0')
      choose('Topology', 'STANDALONE')

      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { engine: 'MONGODB', topology: 'STANDALONE', replicaSetName: null }
      })
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      await openNew({ CreateDbInstance: { ...created, gate }, DbInstance: instanceDetail(9) })
      await fillValid()

      press('Save new instance')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save new instance' }))
      })
      release()
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', INSTANCE_REFUSED],
      ['a name that is taken', 'CONFLICT', INSTANCE_NAME_TAKEN],
      ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
      ['any other refusal', 'INTERNAL', INSTANCE_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
      const { router } = await openNew({ CreateDbInstance: refusedWithCode(code, 'a message of the service') })
      await fillValid()

      press('Save new instance')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/instances/new')
      expect(screen.getByLabelText('Name')).toHaveValue('Main database')
      expectSaveOn(screen.getByRole('button', { name: 'Save new instance' }))
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await openNew({ CreateDbInstance: { networkError: 'offline' } })
      await fillValid()

      press('Save new instance')

      expect(await screen.findByRole('alert')).toHaveTextContent(INSTANCE_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      await openNew({ CreateDbInstance: [refusedWithCode('CONFLICT', 'x'), created], DbInstance: instanceDetail(9) })
      await fillValid()

      press('Save new instance')
      await screen.findAllByRole('alert')
      press('Save new instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})

describe('the edit instance page', () => {
  const saved = (overrides: Record<string, unknown> = {}) =>
    instanceDetail(1, {
      engine: 'MONGODB',
      version: '8.0',
      topology: 'REPLICA_SET',
      replicaSetName: 'rs0',
      environments: ['STAGING', 'PRODUCTION'],
      tls: true,
      srvHost: 'cluster0.example.test',
      params: { retryWrites: true, maxPoolSize: 20, appName: 'qpanel' },
      notes: 'A note',
      nodes: [node(1, { port: 27_017, nodeRole: 'primary' }), node(2, { port: 27_018 })],
      ...overrides
    })

  const openEdit = async (replies: GraphQLReplies = {}) => {
    const stub = stubGraphQL({ NodeServers: SERVERS, DbInstance: saved(), DatacenterOptions: DATACENTERS, ...replies })
    const rendered = await renderRoute('/instances/ins-1/edit')
    await screen.findByLabelText('Name')

    return { stub, ...rendered }
  }

  it('does not save a blank IP on a server that has lost its addresses: it says so on the IP', async () => {
    const sentence = 'This server has no IP address: write one.'
    const bare = node(1, {
      idServer: 'srv-2',
      serverName: 'web-2',
      addresses: [{ host: 'web-2', port: 5432, customHost: null, customPort: null }]
    })
    const { stub, router } = await openEdit({ DbInstance: instanceDetail(1, { nodes: [bare] }), UpdateDbInstance: updated })
    await waitFor(() => {
      expect(nodeField(1, 'Host')).toHaveAccessibleDescription(sentence)
    })

    press('Save instance')

    await waitFor(() => {
      expect(nodeField(1, 'IP')).toHaveAccessibleDescription(sentence)
    })
    expect(stub.calls.map((call) => call.operationName)).not.toContain('UpdateDbInstance')
    expect(router.state.location.pathname).toBe('/instances/ins-1/edit')
  })

  it('says that a saved standalone instance with two nodes has one too many, and does not save it so', async () => {
    const sentence = 'A standalone instance has one node: remove the extra ones, or choose another topology.'
    const { stub } = await openEdit({
      DbInstance: saved({ topology: 'STANDALONE', replicaSetName: null, nodes: [node(1), node(2)] }),
      UpdateDbInstance: updated
    })
    const nodes = screen.getByRole('region', { name: 'Nodes' })

    expect(within(nodes).getByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByRole('button', { name: 'Add node' })).not.toBeInTheDocument()

    press('Save instance')
    // The button is held while the form is judged.
    await waitFor(() => {
      expectSaveOn(screen.getByRole('button', { name: 'Save instance' }))
    })
    fireEvent.click(screen.getByRole('button', { name: 'Remove node 2' }))
    press('Save instance')

    await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
    expect(stub.calls.filter((call) => call.operationName === 'UpdateDbInstance')).toHaveLength(1)
    expect(sentInput(stub, 'UpdateDbInstance').nodes).toHaveLength(1)
  })

  // Forty-nine nodes come with the instance: adding them one at a time redraws the growing form each time.
  it('adds at most 50 nodes', async () => {
    await openEdit({ DbInstance: saved({ nodes: Array.from({ length: 49 }, (_, index) => node(index + 1)) }) })
    const add = screen.getByRole('button', { name: 'Add node' })
    expectOn(add)

    fireEvent.click(add)

    expect(screen.getByRole('group', { name: 'Node 50' })).toBeInTheDocument()
    expectOff(add)
  })

  it('reads the instance named in the address and fills the form with it', async () => {
    const { stub } = await openEdit()

    expect(screen.getByRole('heading', { level: 1, name: 'Edit instance' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Instance 1')
    expect(screen.getByLabelText('Version')).toHaveValue('8.0')
    expect(screen.getByLabelText('Topology')).toHaveValue('REPLICA_SET')
    expect(screen.getByLabelText('Replica set name')).toHaveValue('rs0')
    expect(ticked()).toEqual(['Staging', 'Production'])
    expect(screen.getByLabelText('Uses TLS')).toBeChecked()
    expect(screen.getByLabelText('SRV host')).toHaveValue('cluster0.example.test')
    expect(screen.getByLabelText('Notes')).toHaveValue('A note')
    expect(nodeField(1, 'Datacenter')).toHaveValue('dc-1')
    expect(nodeField(1, 'IP')).toHaveValue('db1.example.test')
    expect(nodeField(1, 'Port')).toHaveValue('27017')
    expect(nodeField(1, 'Role')).toHaveValue('primary')
    expect(nodeField(2, 'Role')).toHaveValue('')
    expect(screen.getByLabelText('Parameter 1 key')).toHaveValue('retryWrites')
    expect(screen.getByLabelText('Parameter 1 type')).toHaveValue('boolean')
    expect(screen.getByLabelText('Parameter 1 value')).toHaveValue('true')
    expect(screen.getByLabelText('Parameter 2 type')).toHaveValue('number')
    expect(screen.getByLabelText('Parameter 2 value')).toHaveValue('20')
    expect(screen.getByLabelText('Parameter 3 type')).toHaveValue('text')
    expect(screen.getByLabelText('Parameter 3 value')).toHaveValue('qpanel')
    expect(screen.getByRole('button', { name: 'Save instance' })).toBeInTheDocument()
    expect(stub.calls.find((call) => call.operationName === 'DbInstance')).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'ins-1' }
    })
  })

  it('shows the engine as text, not as a choice, and still offers the topologies of that engine', async () => {
    await openEdit()

    expect(screen.queryByLabelText('Engine')).not.toBeInTheDocument()
    expect(screen.getByText('MongoDB')).toBeInTheDocument()
    expect(screen.getByText('An instance keeps its engine.')).toBeInTheDocument()
    expect(optionsOf('Topology')).toEqual(['Standalone', 'Replica set', 'Sharded cluster'])
  })

  it('starts with blank fields where the instance has none, and ticks the environments it serves', async () => {
    await openEdit({
      DbInstance: instanceDetail(1, {
        version: null,
        replicaSetName: null,
        environments: ['DEVELOPMENT'],
        srvHost: null,
        notes: null
      })
    })

    expect(screen.getByLabelText('Version')).toHaveValue('')
    expect(ticked()).toEqual(['Development'])
    expect(screen.queryByLabelText('SRV host')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByLabelText('Uses TLS')).not.toBeChecked()
    expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
  })

  it('offers the saved server of a node that the list of its datacenter does not have', async () => {
    await openEdit({ DbInstance: saved({ nodes: [node(7, { idDatacenter: 'dc-1' })] }) })

    await waitFor(() => {
      expect(optionsOf(nodeField(1, 'Host'))).toEqual(['Choose a server', 'server-7', 'web-1', 'web-2'])
    })
    expect(nodeField(1, 'Host')).toHaveValue('srv-7')
  })

  it.each([
    ['loading', { pending: true }],
    ['refused', refusedWithCode('INTERNAL_SERVER_ERROR', 'down')]
  ])('shows the saved server of a node while the list of servers is %s', async (_state, NodeServers) => {
    await openEdit({ NodeServers })

    expect(optionsOf(nodeField(1, 'Host'))).toEqual(['Choose a server', 'server-1'])
    expect(nodeField(1, 'Host')).toHaveValue('srv-1')
  })

  it('asks for the servers of a datacenter again each time the page is opened, so that a new server is offered', async () => {
    const { stub, router } = await openEdit()
    const asked = () => stub.calls.filter((call) => call.operationName === 'NodeServers')
    await waitFor(() => {
      expect(optionsOf(nodeField(1, 'Host'))).toContain('web-2')
    })
    const before = asked().length

    await act(() => router.navigate({ to: '/settings' }))
    await act(() => router.navigate({ to: '/instances/$id/edit', params: { id: 'ins-1' } }))

    await waitFor(() => {
      expect(asked()).toHaveLength(before * 2)
    })
  })

  it('starts on no server, with the address written for it, a node saved before a node named one', async () => {
    await openEdit({
      DbInstance: saved({
        nodes: [
          node(1, {
            idServer: null,
            serverName: null,
            addresses: [{ host: 'old.example.test', port: 5, customHost: 'old.example.test', customPort: 5 }]
          })
        ]
      })
    })

    await waitFor(() => {
      expect(optionsOf(nodeField(1, 'Host'))).toEqual(['Choose a server', 'web-1', 'web-2'])
    })
    expect(nodeField(1, 'Host')).toHaveValue('')
    expect(nodeField(1, 'IP')).toHaveValue('old.example.test')
    expect(nodeField(1, 'Port')).toHaveValue('5')
  })

  it('leaves blank the IP and the port that were not written for a node', async () => {
    await openEdit({
      DbInstance: saved({
        nodes: [node(1, { addresses: [{ host: '10.0.0.1', port: 27_017, customHost: null, customPort: null }] })]
      })
    })

    expect(nodeField(1, 'IP')).toHaveValue('')
    expect(nodeField(1, 'Port')).toHaveValue('')
  })

  it('shows the master name of a Redis Sentinel and no SRV host, and sends the name and none for the host', async () => {
    const { stub } = await openEdit({
      DbInstance: saved({
        engine: 'REDIS',
        topology: 'SENTINEL',
        replicaSetName: 'main',
        srvHost: 'cluster0.example.test',
        nodes: [node(1, { port: 26_379, nodeRole: 'sentinel' })]
      }),
      UpdateDbInstance: updated
    })

    expect(screen.getByLabelText('Master name')).toHaveValue('main')
    expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('SRV host')).not.toBeInTheDocument()
    expect(nodeField(1, 'Role')).toHaveValue('sentinel')
    press('Save instance')

    await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
    expect(sentInput(stub, 'UpdateDbInstance')).toMatchObject({
      topology: 'SENTINEL',
      replicaSetName: 'main',
      srvHost: null,
      nodes: [{ nodeRole: 'sentinel' }]
    })
  })

  it('lists a datacenter of the instance that the first hundred do not hold', async () => {
    await openEdit({
      DbInstance: saved({ nodes: [node(7, { idDatacenter: 'dc-7', datacenterName: 'Far away' })] }),
      DatacenterOptions: datacenterOptionsPage([{ id: 'dc-1', name: 'Hetzner FSN1' }], 150)
    })

    expect(optionsOf(nodeField(1, 'Datacenter'))).toEqual(['Choose a datacenter', 'Far away', 'Hetzner FSN1'])
    expect(nodeField(1, 'Datacenter')).toHaveValue('dc-7')
  })

  it('asks the service again each time it is opened, so that the form never starts from a copy', async () => {
    const { stub, router } = await openEdit({ DbInstances: { data: { dbInstances: { total: 0, items: [] } } } })

    fireEvent.click(screen.getByRole('link', { name: 'Instances' }))
    await screen.findByRole('table', { name: 'Instances' })
    await router.navigate({ to: '/instances/$id/edit', params: { id: 'ins-1' } })
    await screen.findByLabelText('Name')

    expect(stub.calls.filter((call) => call.operationName === 'DbInstance')).toHaveLength(2)
    // The form, then the list's datacenter filter, then the form again: each one asks, none answers from the cache.
    expect(stub.calls.filter((call) => call.operationName === 'DatacenterOptions')).toHaveLength(3)
  })

  it('says it is loading until the instance is read', async () => {
    stubGraphQL({ NodeServers: SERVERS, DbInstance: { pending: true }, DatacenterOptions: DATACENTERS })
    await renderRoute('/instances/ins-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the instance…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
    ['any other refusal', 'INTERNAL', INSTANCE_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({
      NodeServers: SERVERS,
      DbInstance: refusedWithCode(code, 'a message of the service'),
      DatacenterOptions: DATACENTERS
    })
    await renderRoute('/instances/ins-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the instance…')).not.toBeInTheDocument()
  })

  describe('the role of a node', () => {
    const withRoles = (...roles: readonly (string | null)[]) =>
      saved({ nodes: roles.map((nodeRole, index) => node(index + 1, { port: 27_017, nodeRole })) })

    const REPLICA_SET_ROLES = ['No role', 'Data node', 'Arbiter', 'Hidden member', 'Delayed member']

    const rolesSent = (stub: ReturnType<typeof stubGraphQL>) =>
      sentInput(stub, 'UpdateDbInstance').nodes.map((sent) => sent.nodeRole)

    const save = async () => {
      press('Save instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
    }

    it('is chosen as saved, and a saved role the layout lacks is offered as itself, on that node only', async () => {
      await openEdit({ DbInstance: withRoles('primary', 'arbiter', null) })

      expect(nodeField(1, 'Role')).toHaveValue('primary')
      expect(nodeField(2, 'Role')).toHaveValue('arbiter')
      expect(nodeField(3, 'Role')).toHaveValue('')
      expect(optionsOf(nodeField(1, 'Role'))).toEqual([...REPLICA_SET_ROLES, 'primary'])
      expect(optionsOf(nodeField(2, 'Role'))).toEqual(REPLICA_SET_ROLES)
      expect(optionsOf(nodeField(3, 'Role'))).toEqual(REPLICA_SET_ROLES)
    })

    it('is saved as it was when nothing is changed, a role the layout lacks included', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles('primary', 'arbiter', null), UpdateDbInstance: updated })

      await save()

      expect(rolesSent(stub)).toEqual(['primary', 'arbiter', null])
    })

    it('can be changed away from the saved role the layout lacks, and back to it, wherever the node is moved', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles('secondary', 'arbiter'), UpdateDbInstance: updated })
      choose(nodeField(1, 'Role'), 'data')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))

      expect(nodeField(2, 'Role')).toHaveValue('data')
      expect(optionsOf(nodeField(2, 'Role'))).toEqual([...REPLICA_SET_ROLES, 'secondary'])
      expect(optionsOf(nodeField(1, 'Role'))).toEqual(REPLICA_SET_ROLES)

      choose(nodeField(2, 'Role'), 'secondary')
      await save()

      expect(rolesSent(stub)).toEqual(['arbiter', 'secondary'])
    })

    it('loses a role another topology does not offer, which is offered again, unchosen, on the way back', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles('primary', 'arbiter', 'data'), UpdateDbInstance: updated })

      choose('Topology', 'SHARDED')

      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toContain('mongos router')
      })
      expect(optionsOf(nodeField(1, 'Role'))).not.toContain('primary')
      expect(nodeField(1, 'Role')).toHaveValue('')
      expect(nodeField(2, 'Role')).toHaveValue('arbiter')
      expect(nodeField(3, 'Role')).toHaveValue('')

      choose('Topology', 'REPLICA_SET')

      await waitFor(() => {
        expect(optionsOf(nodeField(1, 'Role'))).toEqual([...REPLICA_SET_ROLES, 'primary'])
      })
      expect(nodeField(1, 'Role')).toHaveValue('')
      await save()
      expect(rolesSent(stub)).toEqual([null, 'arbiter', null])
    })

    it('is not asked, and is sent as none, once the topology has no role to offer', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles('primary', 'arbiter'), UpdateDbInstance: updated })

      choose('Topology', 'STANDALONE')

      await waitFor(() => {
        noRoleChoice(1)
      })
      noRoleChoice(2)
      // Standalone has one node: the second goes before the save.
      fireEvent.click(screen.getByRole('button', { name: 'Remove node 2' }))
      await save()
      expect(rolesSent(stub)).toEqual([null])
    })

    it('stays on offer, alone, on a layout with no role, on the node that was saved with it', async () => {
      const { stub } = await openEdit({
        DbInstance: saved({
          engine: 'REDIS',
          topology: 'CLUSTER',
          replicaSetName: null,
          nodes: [node(1, { nodeRole: 'master' }), node(2)]
        }),
        UpdateDbInstance: updated
      })

      expect(optionsOf(nodeField(1, 'Role'))).toEqual(['No role', 'Master'])
      expect(nodeField(1, 'Role')).toHaveValue('master')
      noRoleChoice(2)
      await save()
      expect(rolesSent(stub)).toEqual(['master', null])
    })

    it('keeps the saved role with its node when another node is removed', async () => {
      await openEdit({ DbInstance: withRoles('arbiter', 'primary') })

      fireEvent.click(screen.getByRole('button', { name: 'Remove node 1' }))

      expect(nodeField(1, 'Role')).toHaveValue('primary')
      expect(optionsOf(nodeField(1, 'Role'))).toEqual([...REPLICA_SET_ROLES, 'primary'])
    })

    it('offers nothing extra on a node that is added', async () => {
      await openEdit({ DbInstance: withRoles('primary') })

      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))

      expect(optionsOf(nodeField(2, 'Role'))).toEqual(REPLICA_SET_ROLES)
      expect(nodeField(2, 'Role')).toHaveValue('')
    })

    it('says beside the choice that a saved role is too long', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles(null, 'r'.repeat(101)) })

      press('Save instance')

      expect(await screen.findByText('Use at most 100 characters.')).toBeInTheDocument()
      expect(nodeField(2, 'Role')).toBeInvalid()
      expect(nodeField(1, 'Role')).toBeValid()
      expect(stub.calls.map((call) => call.operationName)).not.toContain('UpdateDbInstance')
    })
  })

  it('sends the environments as ticked, and refuses to save with none', async () => {
    const { stub } = await openEdit({ UpdateDbInstance: updated })
    tick('Staging')
    tick('Production')

    press('Save instance')

    expect(await screen.findByText('Choose at least one environment.')).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).not.toContain('UpdateDbInstance')

    tick('Testing')
    tick('Production')
    press('Save instance')

    await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
    expect(stub.calls.find((call) => call.operationName === 'UpdateDbInstance')?.variables).toMatchObject({
      input: { environments: ['TESTING', 'PRODUCTION'] }
    })
  })

  it('sends every field but the engine, with the id of the page, then shows the page of the instance', async () => {
    const { stub, router } = await openEdit({ UpdateDbInstance: updated })

    fill('Name', '  Renamed  ')
    tick('Development')
    tick('Staging')
    choose(nodeField(2, 'IP'), 'db9.example.test')
    fireEvent.click(screen.getByRole('button', { name: 'Remove parameter 3' }))
    press('Save instance')

    await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
    expect(router.state.location.pathname).toBe('/instances/ins-1')
    const call = stub.calls.find((candidate) => candidate.operationName === 'UpdateDbInstance')
    expect(call).toMatchObject({ authorization: 'Bearer access:tok-1' })
    expect(call?.variables).toStrictEqual({
      id: 'ins-1',
      input: {
        name: 'Renamed',
        version: '8.0',
        topology: 'REPLICA_SET',
        replicaSetName: 'rs0',
        environments: ['DEVELOPMENT', 'PRODUCTION'],
        tls: true,
        srvHost: 'cluster0.example.test',
        params: { retryWrites: true, maxPoolSize: 20 },
        notes: 'A note',
        nodes: [
          { idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 27_017 }], nodeRole: 'primary' },
          { idServer: 'srv-2', addresses: [{ host: 'db9.example.test', port: 27_018 }], nodeRole: null }
        ]
      }
    })
  })

  it.each([
    ['a field the service refused', 'BAD_USER_INPUT', INSTANCE_REFUSED],
    ['a name that is taken', 'CONFLICT', INSTANCE_NAME_TAKEN],
    ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
    ['any other refusal', 'INTERNAL', INSTANCE_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s, and stays on the form', async (_label, code, sentence) => {
    const { router } = await openEdit({ UpdateDbInstance: refusedWithCode(code, 'a message of the service') })

    press('Save instance')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/instances/ins-1/edit')
  })

  it('has a Cancel link back to the page of the instance', async () => {
    await openEdit()

    expect(screen.getByRole('link', { name: 'Cancel instance form' })).toHaveAttribute('href', '/instances/ins-1')
    expectSaveButton(screen.getByRole('button', { name: 'Save instance' }), 'Save instance')
    expectFormCross(screen.getByRole('link', { name: 'Cancel instance form' }), 'Cancel instance form')
  })
})
