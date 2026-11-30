import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { DATACENTER_OPTIONS_UNAVAILABLE } from '@/datacenters/messages'
import {
  INSTANCE_GONE,
  INSTANCE_LOAD_UNAVAILABLE,
  INSTANCE_NAME_TAKEN,
  INSTANCE_REFUSED,
  INSTANCE_SAVE_UNAVAILABLE
} from '@/instances/messages'

import { datacenterOptionsPage } from '../helpers/datacenters'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { instanceDetail, node } from '../helpers/instances'
import { renderRoute } from '../helpers/render'

const DATACENTERS = datacenterOptionsPage([
  { id: 'dc-1', name: 'Hetzner FSN1' },
  { id: 'dc-2', name: 'Home rack' }
])

const created = { data: { createDbInstance: { id: 'ins-9' } } }
const updated = { data: { updateDbInstance: { id: 'ins-1' } } }

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const optionsOf = (label: string) =>
  within(screen.getByLabelText(label))
    .getAllByRole('option')
    .map((option) => option.textContent)

/** Fills a node, the first one being the one the form starts with. The role is a value of the engine's list. */
const fillNode = (number: number, datacenter: string, host: string, port: string, role = '') => {
  choose(`Node ${String(number)} datacenter`, datacenter)
  fill(`Node ${String(number)} host`, host)
  fill(`Node ${String(number)} port`, port)
  choose(`Node ${String(number)} role`, role)
}

const ENVIRONMENT_NAMES = ['Development', 'Testing', 'Staging', 'Production']

/** The labels of the environments that are ticked, in the order of the form. */
const ticked = () => ENVIRONMENT_NAMES.filter((name) => (screen.getByLabelText(name) as HTMLInputElement).checked)

/** The new instance form, shown, with the datacenters in. */
const openNew = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ DatacenterOptions: DATACENTERS, ...replies })
  const rendered = await renderRoute('/instances/new')
  await screen.findByLabelText('Name')

  return { stub, ...rendered }
}

/** A valid PostgreSQL form, ready to be sent: it serves production. */
const fillValid = () => {
  fill('Name', 'Main database')
  tick('Production')
  fillNode(1, 'dc-1', 'db1.example.test', '5432')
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
    expect(screen.getByLabelText('Node 1 role')).toHaveValue('')
    expect(screen.getByLabelText('Uses TLS')).not.toBeChecked()
    expect(screen.getByLabelText('SRV host')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Node 1' })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Node 2' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /Parameter/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/instances')
    expect(screen.getByRole('button', { name: 'Create instance' })).toBeEnabled()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])
    expect(stub.calls[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
  })

  it('offers the engines, the environments and the topologies of the engine', async () => {
    await openNew()

    expect(optionsOf('Engine')).toEqual(['MongoDB', 'Redis', 'PostgreSQL', 'MySQL'])
    expect(
      within(screen.getByRole('group', { name: 'Environments' }))
        .getAllByRole('checkbox')
        .map((box) => box.closest('label')?.textContent)
    ).toEqual(ENVIRONMENT_NAMES)
    expect(optionsOf('Topology')).toEqual(['Standalone', 'Replica set', 'Cluster'])
    expect(optionsOf('Node 1 datacenter')).toEqual(['Choose a datacenter', 'Hetzner FSN1', 'Home rack'])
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

      expect(screen.getByLabelText('Node 1 datacenter')).toHaveAccessibleDescription('Only the first 1 of 150 are listed.')
    })

    it('says nothing when they are all listed', async () => {
      await openNew()

      expect(screen.getByLabelText('Node 1 datacenter')).not.toHaveAccessibleDescription()
    })
  })

  describe('the engine and the topology', () => {
    it.each([
      ['MONGODB', ['Standalone', 'Replica set', 'Sharded']],
      ['REDIS', ['Standalone', 'Cluster', 'Sentinel']],
      ['POSTGRES', ['Standalone', 'Replica set', 'Cluster']],
      ['MYSQL', ['Standalone', 'Replica set', 'Cluster']]
    ])('lists for %s only the topologies it has', async (engine, topologies) => {
      await openNew()

      choose('Engine', engine)

      await waitFor(() => {
        expect(optionsOf('Topology')).toEqual(topologies)
      })
    })

    it('puts the topology back on standalone when the new engine does not have it', async () => {
      await openNew()
      choose('Topology', 'REPLICA_SET')

      choose('Engine', 'REDIS')

      await waitFor(() => {
        expect(screen.getByLabelText('Topology')).toHaveValue('STANDALONE')
      })
    })

    it('sends standalone, not the topology the old engine had, when the engine was changed', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()
      choose('Topology', 'CLUSTER')

      choose('Engine', 'MONGODB')
      press('Create instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { engine: 'MONGODB', topology: 'STANDALONE' }
      })
    })

    it('keeps the topology when the new engine has it too', async () => {
      await openNew()
      choose('Topology', 'CLUSTER')

      choose('Engine', 'REDIS')

      await waitFor(() => {
        expect(optionsOf('Topology')).toEqual(['Standalone', 'Cluster', 'Sentinel'])
      })
      expect(screen.getByLabelText('Topology')).toHaveValue('CLUSTER')
    })

    it('asks for the replica set name of a MongoDB replica set only', async () => {
      await openNew()

      choose('Engine', 'MONGODB')
      expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()

      choose('Topology', 'REPLICA_SET')
      expect(await screen.findByLabelText('Replica set name')).toBeInTheDocument()

      choose('Topology', 'SHARDED')
      await waitFor(() => {
        expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
      })
      choose('Topology', 'REPLICA_SET')
      choose('Engine', 'POSTGRES')
      expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
    })
  })

  describe('the role of a node', () => {
    it.each([
      [
        'MONGODB',
        ['No role', 'Data node', 'Arbiter', 'Hidden member', 'Delayed member', 'mongos router', 'Config server', 'Shard member']
      ],
      ['POSTGRES', ['No role', 'Primary', 'Replica', 'Witness', 'Proxy']],
      ['MYSQL', ['No role', 'Primary', 'Replica', 'Router', 'Arbitrator']],
      ['REDIS', ['No role', 'Master', 'Replica', 'Sentinel']]
    ])('is a choice among the roles of %s, or none, on every node', async (engine, roles) => {
      await openNew()
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))

      choose('Engine', engine)

      await waitFor(() => {
        expect(optionsOf('Node 1 role')).toEqual(roles)
      })
      expect(optionsOf('Node 2 role')).toEqual(roles)
      expect(screen.getByLabelText('Node 1 role').tagName).toBe('SELECT')
      expect(screen.getByLabelText('Node 2 role')).toHaveValue('')
      expect(screen.getByLabelText('Node 1 role')).toHaveAccessibleDescription('Optional. What this server does.')
    })

    it('is sent as the value of the choice', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()
      choose('Engine', 'MONGODB')
      await waitFor(() => {
        expect(optionsOf('Node 1 role')).toContain('mongos router')
      })
      choose('Node 1 role', 'mongos')

      press('Create instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { nodes: [{ nodeRole: 'mongos' }] }
      })
    })

    it('is cleared on every node when the engine changes, even one both engines have', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()
      choose('Node 1 role', 'replica')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fillNode(2, 'dc-2', 'db2.example.test', '5433', 'witness')

      choose('Engine', 'MYSQL')

      await waitFor(() => {
        expect(optionsOf('Node 1 role')).toContain('Arbitrator')
      })
      expect(screen.getByLabelText('Node 1 role')).toHaveValue('')
      expect(screen.getByLabelText('Node 2 role')).toHaveValue('')
      press('Create instance')
      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { engine: 'MYSQL', nodes: [{ nodeRole: null }, { nodeRole: null }] }
      })
    })

    it('stays with its node when the node is moved', async () => {
      await openNew()
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      choose('Node 1 role', 'primary')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))

      expect(screen.getByLabelText('Node 1 role')).toHaveValue('')
      expect(screen.getByLabelText('Node 2 role')).toHaveValue('primary')
    })
  })

  describe('the environments', () => {
    it('are needed: it says so beside the group, sends nothing, and drops the sentence once one is ticked', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fill('Name', 'Main database')
      fillNode(1, 'dc-1', 'db1.example.test', '5432')

      press('Create instance')

      expect(await screen.findByRole('alert')).toHaveTextContent('Choose at least one environment.')
      expect(screen.getByRole('group', { name: 'Environments' })).toHaveAccessibleDescription('Choose at least one environment.')
      expect(screen.getByLabelText('Development')).toBeInvalid()
      expect(screen.getByLabelText('Production')).toBeInvalid()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])

      tick('Testing')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
      expect(screen.getByLabelText('Testing')).toBeValid()
    })

    it('are asked for again when every tick is taken away', async () => {
      const { stub } = await openNew()
      fillValid()

      tick('Production')
      press('Create instance')

      expect(await screen.findByText('Choose at least one environment.')).toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])
    })

    it('are sent in the order of the form, however they were ticked', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()
      tick('Staging')
      tick('Development')
      expect(ticked()).toEqual(['Development', 'Staging', 'Production'])

      press('Create instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 9' })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbInstance')?.variables).toMatchObject({
        input: { environments: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] }
      })
    })
  })

  describe('before anything is sent', () => {
    it('asks for the name, an environment and each field of the node, and sends nothing', async () => {
      const { stub } = await openNew()

      press('Create instance')

      expect(await screen.findByText('Enter the instance name.')).toBeInTheDocument()
      expect(screen.getByText('Choose at least one environment.')).toBeInTheDocument()
      expect(screen.getByText('Choose the datacenter.')).toBeInTheDocument()
      expect(screen.getByText('Enter the host.')).toBeInTheDocument()
      expect(screen.getByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toBeInvalid()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])
    })

    it('holds the name to 100 characters, and accepts exactly 100', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()

      fill('Name', 'n'.repeat(101))
      press('Create instance')
      expect(await screen.findByText('The name is at most 100 characters.')).toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])

      fill('Name', 'n'.repeat(100))
      press('Create instance')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbInstance')
      })
    })

    it.each([
      ['Version', 50, 'Use at most 50 characters.'],
      ['Notes', 10_000, 'Use at most 10000 characters.']
    ])('holds %s to %i characters, and accepts exactly that many', async (label, max, sentence) => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()

      fill(label, 'x'.repeat(max + 1))
      press('Create instance')
      expect(await screen.findByText(sentence)).toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])

      fill(label, 'x'.repeat(max))
      press('Create instance')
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
      fillValid()

      fill('Node 1 host', host)
      press('Create instance')

      expect(await screen.findByText('Enter a host name or an IP address, with no port or scheme.')).toBeInTheDocument()
      expect(screen.getByLabelText('Node 1 host')).toBeInvalid()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])
    })

    it.each(['0', '65536', 'abc', '1.5', '-1'])('refuses the port %j', async (port) => {
      await openNew()
      fillValid()

      fill('Node 1 port', port)
      press('Create instance')

      expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(screen.getByLabelText('Node 1 port')).toBeInvalid()
    })

    it('refuses an SRV host that is not a host', async () => {
      await openNew()
      fillValid()

      fill('SRV host', 'cluster0:27017')
      press('Create instance')

      expect(await screen.findByText('Enter a host name or an IP address, with no port or scheme.')).toBeInTheDocument()
      expect(screen.getByLabelText('SRV host')).toBeInvalid()
    })

    it('names the node that is wrong', async () => {
      await openNew()
      fillValid()
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fillNode(2, 'dc-2', 'db2.example.test', '0')

      press('Create instance')

      expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
      expect(screen.getByLabelText('Node 2 port')).toBeInvalid()
      expect(screen.getByLabelText('Node 1 port')).toBeValid()
    })
  })

  describe('the nodes', () => {
    it('adds a node, empty, at the end, and removes any of them but the last one left', async () => {
      await openNew()
      const remove = (number: number) => screen.getByRole('button', { name: `Remove node ${String(number)}` })

      expect(remove(1)).toBeDisabled()

      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      expect(screen.getByRole('group', { name: 'Node 3' })).toBeInTheDocument()
      expect(screen.getByLabelText('Node 3 host')).toHaveValue('')
      expect(remove(1)).toBeEnabled()

      fillNode(1, 'dc-1', 'one.example.test', '1')
      fillNode(2, 'dc-2', 'two.example.test', '2')
      fillNode(3, 'dc-1', 'three.example.test', '3')
      fireEvent.click(remove(2))

      expect(screen.queryByRole('group', { name: 'Node 3' })).not.toBeInTheDocument()
      expect(screen.getByLabelText('Node 1 host')).toHaveValue('one.example.test')
      expect(screen.getByLabelText('Node 2 host')).toHaveValue('three.example.test')

      fireEvent.click(remove(2))
      expect(remove(1)).toBeDisabled()
    })

    it('moves a node up or down, and cannot move the first one up or the last one down', async () => {
      await openNew()
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fillNode(1, 'dc-1', 'one.example.test', '1')
      fillNode(2, 'dc-2', 'two.example.test', '2', 'replica')
      fillNode(3, 'dc-1', 'three.example.test', '3')
      const hosts = () =>
        [1, 2, 3].map((number) => (screen.getByLabelText(`Node ${String(number)} host`) as HTMLInputElement).value)

      expect(screen.getByRole('button', { name: 'Move node 1 up' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Move node 3 down' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Move node 1 down' })).toBeEnabled()
      expect(screen.getByRole('button', { name: 'Move node 3 up' })).toBeEnabled()

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))
      expect(hosts()).toEqual(['two.example.test', 'one.example.test', 'three.example.test'])
      expect(screen.getByLabelText('Node 1 role')).toHaveValue('replica')
      expect(screen.getByLabelText('Node 1 datacenter')).toHaveValue('dc-2')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 3 up' }))
      expect(hosts()).toEqual(['two.example.test', 'three.example.test', 'one.example.test'])

      fireEvent.click(screen.getByRole('button', { name: 'Move node 2 down' }))
      expect(hosts()).toEqual(['two.example.test', 'one.example.test', 'three.example.test'])

      fireEvent.click(screen.getByRole('button', { name: 'Move node 2 up' }))
      expect(hosts()).toEqual(['one.example.test', 'two.example.test', 'three.example.test'])
    })
  })

  describe('the parameters', () => {
    const addParam = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }))
    }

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
      fillValid()
      addParam()
      fill('Parameter 1 key', '1bad')
      choose('Parameter 1 type', 'number')
      fill('Parameter 1 value', 'abc')

      press('Create instance')

      expect(
        await screen.findByText('A key starts with a letter and has up to 64 letters, digits or underscores.')
      ).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 1 key')).toBeInvalid()

      fill('Parameter 1 key', 'good')
      press('Create instance')

      expect(await screen.findByText('Enter a number.')).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 1 value')).toBeInvalid()
      expect(screen.getByLabelText('Parameter 1 key')).toBeValid()
    })

    it('says a key is used twice, beside the second', async () => {
      await openNew()
      fillValid()
      addParam()
      addParam()
      fill('Parameter 1 key', 'same')
      fill('Parameter 2 key', 'same')

      press('Create instance')

      expect(await screen.findByText('This key is used twice.')).toBeInTheDocument()
      expect(screen.getByLabelText('Parameter 2 key')).toBeInvalid()
      expect(screen.getByLabelText('Parameter 1 key')).toBeValid()
    })

    it('says the parameters are too large as one sentence of their own, and sends nothing', async () => {
      const { stub } = await openNew()
      fillValid()
      addParam()
      fill('Parameter 1 key', 'big')
      fill('Parameter 1 value', 'x'.repeat(5000))

      press('Create instance')

      expect(await screen.findByRole('alert')).toHaveTextContent('The parameters are at most 4096 bytes as JSON.')
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DatacenterOptions'])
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
        expect(optionsOf('Node 1 role')).toContain('Data node')
      })
      fillNode(1, 'dc-1', ' DB1.Example.test ', ' 27017 ', 'data')
      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))
      fillNode(2, 'dc-2', '10.0.0.2', '27018')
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
      press('Create instance')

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
            { idDatacenter: 'dc-1', host: 'db1.example.test', port: 27_017, nodeRole: 'data' },
            { idDatacenter: 'dc-2', host: '10.0.0.2', port: 27_018, nodeRole: null }
          ]
        }
      })
    })

    it('says "none" with a null for what is left blank', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()

      press('Create instance')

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
          nodes: [{ idDatacenter: 'dc-1', host: 'db1.example.test', port: 5432, nodeRole: null }]
        }
      })
    })

    it('drops the replica set name typed for a topology that no longer has one', async () => {
      const { stub } = await openNew({ CreateDbInstance: created, DbInstance: instanceDetail(9) })
      fillValid()
      choose('Engine', 'MONGODB')
      choose('Topology', 'REPLICA_SET')
      fill('Replica set name', 'rs0')
      choose('Topology', 'STANDALONE')

      press('Create instance')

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
      fillValid()

      press('Create instance')

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Create instance' })).toBeDisabled()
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
      fillValid()

      press('Create instance')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/instances/new')
      expect(screen.getByLabelText('Name')).toHaveValue('Main database')
      expect(screen.getByRole('button', { name: 'Create instance' })).toBeEnabled()
    })

    it('says its own sentence when the service cannot be reached', async () => {
      await openNew({ CreateDbInstance: { networkError: 'offline' } })
      fillValid()

      press('Create instance')

      expect(await screen.findByRole('alert')).toHaveTextContent(INSTANCE_SAVE_UNAVAILABLE)
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      await openNew({ CreateDbInstance: [refusedWithCode('CONFLICT', 'x'), created], DbInstance: instanceDetail(9) })
      fillValid()

      press('Create instance')
      await screen.findByRole('alert')
      press('Create instance')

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
    const stub = stubGraphQL({ DbInstance: saved(), DatacenterOptions: DATACENTERS, ...replies })
    const rendered = await renderRoute('/instances/ins-1/edit')
    await screen.findByLabelText('Name')

    return { stub, ...rendered }
  }

  // Forty-nine nodes come with the instance: adding them one at a time redraws the growing form each time.
  it('adds at most 50 nodes', async () => {
    await openEdit({ DbInstance: saved({ nodes: Array.from({ length: 49 }, (_, index) => node(index + 1)) }) })
    const add = screen.getByRole('button', { name: 'Add node' })
    expect(add).toBeEnabled()

    fireEvent.click(add)

    expect(screen.getByRole('group', { name: 'Node 50' })).toBeInTheDocument()
    expect(add).toBeDisabled()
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
    expect(screen.getByLabelText('Node 1 datacenter')).toHaveValue('dc-1')
    expect(screen.getByLabelText('Node 1 host')).toHaveValue('db1.example.test')
    expect(screen.getByLabelText('Node 1 port')).toHaveValue('27017')
    expect(screen.getByLabelText('Node 1 role')).toHaveValue('primary')
    expect(screen.getByLabelText('Node 2 role')).toHaveValue('')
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
    expect(optionsOf('Topology')).toEqual(['Standalone', 'Replica set', 'Sharded'])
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
    expect(screen.getByLabelText('SRV host')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
    expect(screen.getByLabelText('Uses TLS')).not.toBeChecked()
    expect(screen.queryByLabelText('Replica set name')).not.toBeInTheDocument()
  })

  it('lists a datacenter of the instance that the first hundred do not hold', async () => {
    await openEdit({
      DbInstance: saved({ nodes: [node(7, { idDatacenter: 'dc-7', datacenterName: 'Far away' })] }),
      DatacenterOptions: datacenterOptionsPage([{ id: 'dc-1', name: 'Hetzner FSN1' }], 150)
    })

    expect(optionsOf('Node 1 datacenter')).toEqual(['Choose a datacenter', 'Far away', 'Hetzner FSN1'])
    expect(screen.getByLabelText('Node 1 datacenter')).toHaveValue('dc-7')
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
    stubGraphQL({ DbInstance: { pending: true }, DatacenterOptions: DATACENTERS })
    await renderRoute('/instances/ins-1/edit')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the instance…')
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
  })

  it.each([
    ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
    ['any other refusal', 'INTERNAL', INSTANCE_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no form', async (_label, code, sentence) => {
    stubGraphQL({ DbInstance: refusedWithCode(code, 'a message of the service'), DatacenterOptions: DATACENTERS })
    await renderRoute('/instances/ins-1/edit')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the instance…')).not.toBeInTheDocument()
  })

  describe('the role of a node', () => {
    const withRoles = (...roles: readonly (string | null)[]) =>
      saved({ nodes: roles.map((nodeRole, index) => node(index + 1, { port: 27_017, nodeRole })) })

    const MONGO_ROLES = [
      'No role',
      'Data node',
      'Arbiter',
      'Hidden member',
      'Delayed member',
      'mongos router',
      'Config server',
      'Shard member'
    ]

    it('is chosen as saved, and a saved role the engine lacks is offered as itself, on that node only', async () => {
      await openEdit({ DbInstance: withRoles('primary', 'arbiter', null) })

      expect(screen.getByLabelText('Node 1 role')).toHaveValue('primary')
      expect(screen.getByLabelText('Node 2 role')).toHaveValue('arbiter')
      expect(screen.getByLabelText('Node 3 role')).toHaveValue('')
      expect(optionsOf('Node 1 role')).toEqual([...MONGO_ROLES, 'primary'])
      expect(optionsOf('Node 2 role')).toEqual(MONGO_ROLES)
      expect(optionsOf('Node 3 role')).toEqual(MONGO_ROLES)
    })

    it('can be changed away from the saved role the engine lacks, and back to it, wherever the node is moved', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles('secondary', 'arbiter'), UpdateDbInstance: updated })
      choose('Node 1 role', 'data')

      fireEvent.click(screen.getByRole('button', { name: 'Move node 1 down' }))

      expect(screen.getByLabelText('Node 2 role')).toHaveValue('data')
      expect(optionsOf('Node 2 role')).toEqual([...MONGO_ROLES, 'secondary'])
      expect(optionsOf('Node 1 role')).toEqual(MONGO_ROLES)

      choose('Node 2 role', 'secondary')
      press('Save instance')

      await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
      expect(stub.calls.find((call) => call.operationName === 'UpdateDbInstance')?.variables).toMatchObject({
        input: { nodes: [{ nodeRole: 'arbiter' }, { nodeRole: 'secondary' }] }
      })
    })

    it('keeps the saved role with its node when another node is removed', async () => {
      await openEdit({ DbInstance: withRoles('arbiter', 'primary') })

      fireEvent.click(screen.getByRole('button', { name: 'Remove node 1' }))

      expect(screen.getByLabelText('Node 1 role')).toHaveValue('primary')
      expect(optionsOf('Node 1 role')).toEqual([...MONGO_ROLES, 'primary'])
    })

    it('offers nothing extra on a node that is added', async () => {
      await openEdit({ DbInstance: withRoles('primary') })

      fireEvent.click(screen.getByRole('button', { name: 'Add node' }))

      expect(optionsOf('Node 2 role')).toEqual(MONGO_ROLES)
      expect(screen.getByLabelText('Node 2 role')).toHaveValue('')
    })

    it('says beside the choice that a saved role is too long', async () => {
      const { stub } = await openEdit({ DbInstance: withRoles(null, 'r'.repeat(101)) })

      press('Save instance')

      expect(await screen.findByText('Use at most 100 characters.')).toBeInTheDocument()
      expect(screen.getByLabelText('Node 2 role')).toBeInvalid()
      expect(screen.getByLabelText('Node 1 role')).toBeValid()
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
    fill('Node 2 host', 'db9.example.test')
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
          { idDatacenter: 'dc-1', host: 'db1.example.test', port: 27_017, nodeRole: 'primary' },
          { idDatacenter: 'dc-2', host: 'db9.example.test', port: 27_018, nodeRole: null }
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

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/instances/ins-1/edit')
  })

  it('has a Cancel link back to the page of the instance', async () => {
    await openEdit()

    expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/instances/ins-1')
  })
})
