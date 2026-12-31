import { MASK } from '@axiumine/qpanel-common/connection/types'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ACCOUNT_DELETE_UNAVAILABLE, ACCOUNT_GONE, ACCOUNT_REFUSED, ACCOUNT_SAVE_UNAVAILABLE } from '@/accounts/messages'
import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { INSTANCE_DELETE_UNAVAILABLE, INSTANCE_GONE, INSTANCE_IN_USE, INSTANCE_LOAD_UNAVAILABLE } from '@/instances/messages'

import { accountConnectionReply, connectionNode } from '../helpers/connection'
import { buttonsOf, cellsOf, columnsOf, credentialRow, passwordText } from '../helpers/credentials'
import { datacenterOptionsPage } from '../helpers/datacenters'
import { cancelDeletion } from '../helpers/dialogs'
import { expectOnLineOf, fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import {
  expectFormCross,
  expectIconButton,
  expectOff,
  expectOn,
  expectPasswordToggle,
  expectSaveButton,
  expectSaveOn
} from '../helpers/icons'
import { account, FAKE_PASSWORD, instanceDetail, instancesPage, node } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'

const open = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ DbInstance: instanceDetail(1, overrides), ...replies })
  const rendered = await renderRoute('/instances/ins-1')
  await screen.findByRole('heading', { level: 1, name: 'Instance 1' })

  return { stub, ...rendered }
}

const detail = (name: string) => {
  const term = within(screen.getByRole('region', { name: 'Details' })).getByText(name, { selector: 'dt' })

  return term.nextElementSibling?.textContent
}

const accountsTable = () => screen.getByRole('table', { name: 'Instance accounts' })

describe('the instance page', () => {
  it('shows the instance with every field, inside the shell, asking the service for it by id', async () => {
    const { stub } = await open({
      engine: 'MONGODB',
      topology: 'REPLICA_SET',
      replicaSetName: 'rs0',
      environments: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'],
      tls: true,
      srvHost: 'cluster0.example.test',
      notes: 'A note\nover two lines'
    })

    expect(screen.getByRole('link', { name: 'Instances' })).toHaveClass('font-semibold')
    expect(screen.getByText('MongoDB', { selector: 'span' })).toBeInTheDocument()
    expect(detail('Engine')).toBe('MongoDB')
    expect(detail('Version')).toBe('16.4')
    expect(detail('Topology')).toBe('Replica set')
    expect(detail('Replica set name')).toBe('rs0')
    expect(detail('Environments')).toBe('Development, Staging, Production')
    expect(detail('TLS')).toBe('Yes')
    expect(detail('SRV host')).toBe('cluster0.example.test')
    expect(detail('Notes')).toBe('A note\nover two lines')
    expect(screen.getByText('Created 28/11/2026. Last changed 29/11/2026.')).toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'DbInstance',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'ins-1' }
    })
  })

  const terms = () =>
    Array.from(screen.getByRole('region', { name: 'Details' }).querySelectorAll('dt')).map((term) => term.textContent)

  it('says a dash where a field is empty, no TLS, and leaves out a replica set name that is not set', async () => {
    await open({ engine: 'MONGODB', topology: 'REPLICA_SET', version: null, srvHost: null, notes: null, replicaSetName: null })

    expect(detail('Version')).toBe('—')
    expect(detail('SRV host')).toBe('—')
    expect(detail('Notes')).toBe('—')
    expect(detail('Environments')).toBe('Production')
    expect(detail('TLS')).toBe('No')
    expect(terms()).toEqual(['Engine', 'Version', 'Topology', 'Environments', 'TLS', 'SRV host', 'Notes'])
  })

  it.each(['REDIS', 'POSTGRES', 'MYSQL'])('has no SRV host line for %s, whatever was saved', async (engine) => {
    await open({ engine, srvHost: 'cluster0.example.test', replicaSetName: 'rs0', topology: 'REPLICA_SET' })

    expect(terms()).toEqual(['Engine', 'Version', 'Topology', 'Environments', 'TLS', 'Notes'])
    expect(screen.queryByText('cluster0.example.test')).not.toBeInTheDocument()
    expect(screen.queryByText('rs0')).not.toBeInTheDocument()
  })

  it('names the master of a Redis Sentinel as the master name', async () => {
    await open({ engine: 'REDIS', topology: 'SENTINEL', replicaSetName: 'main' })

    expect(detail('Topology')).toBe('Sentinel')
    expect(detail('Master name')).toBe('main')
    expect(terms()).toEqual(['Engine', 'Version', 'Topology', 'Master name', 'Environments', 'TLS', 'Notes'])
  })

  it.each([
    ['MONGODB', 'SHARDED', 'Sharded cluster'],
    ['REDIS', 'REPLICA_SET', 'Master with replicas'],
    ['REDIS', 'CLUSTER', 'Redis Cluster'],
    ['POSTGRES', 'REPLICA_SET', 'Primary with standbys'],
    ['POSTGRES', 'CLUSTER', 'High-availability cluster'],
    ['MYSQL', 'REPLICA_SET', 'Source with replicas'],
    ['MYSQL', 'CLUSTER', 'Cluster (InnoDB, Galera, NDB)']
  ])('calls the topology of %s %s by the name that engine gives it', async (engine, topology, label) => {
    await open({ engine, topology })

    expect(detail('Topology')).toBe(label)
  })

  it('lists the nodes in their order, with the datacenter, server, addresses and role', async () => {
    await open({ nodes: [node(1, { nodeRole: 'witness', port: 27_017 }), node(2, { nodeRole: null })] })

    const rows = within(screen.getByRole('table', { name: 'Instance nodes' })).getAllByRole('row')
    expect(
      rows.map((row) =>
        within(row)
          .queryAllByRole('cell')
          .map((cell) => cell.textContent)
      )
    ).toEqual([
      [],
      // The filters.
      ['', '', '', ''],
      ['Datacenter 1', 'server-1', 'db1.example.test:27017', 'Witness'],
      ['Datacenter 2', 'server-2', 'db2.example.test:5432', '—']
    ])
  })

  it('lists every address of a node, and a dash for a node that names no server', async () => {
    const addresses = [
      { host: '10.0.0.1', port: 5432 },
      { host: '2001:db8::1', port: 6000 }
    ]
    await open({ nodes: [node(1, { idServer: null, serverName: null, addresses })] })

    const cells = within(screen.getByRole('table', { name: 'Instance nodes' })).getAllByRole('cell')

    // After the four filters.
    expect(cells.slice(4).map((cell) => cell.textContent)).toEqual([
      'Datacenter 1',
      '—',
      '10.0.0.1:5432, [2001:db8::1]:6000',
      '—'
    ])
    expect(within(cells[5] as HTMLElement).queryByRole('link')).not.toBeInTheDocument()
  })

  it('links the datacenter and the server of each node to their pages', async () => {
    await open({ nodes: [node(1), node(2)] })

    const links = within(screen.getByRole('table', { name: 'Instance nodes' })).getAllByRole('link')

    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Datacenter 1', '/datacenters/dc-1'],
      ['server-1', '/servers/srv-1'],
      ['Datacenter 2', '/datacenters/dc-2'],
      ['server-2', '/servers/srv-2']
    ])
  })

  describe('sorting the nodes', () => {
    const NODES = [
      node(1, { datacenterName: 'Rome', host: 'db10.example.test', port: 27_017, nodeRole: null }),
      node(2, { datacenterName: 'amsterdam', host: 'db2.example.test', port: 5432, nodeRole: 'hidden' }),
      node(3, { datacenterName: 'Berlin', host: 'db9.example.test', port: 9000, nodeRole: 'arbiter' })
    ]
    const nodesTable = () => screen.getByRole('table', { name: 'Instance nodes' })
    const hosts = () =>
      within(nodesTable())
        .getAllByRole('row')
        .slice(2)
        .map((row) => within(row).getAllByRole('cell')[2]?.textContent?.split('.')[0])

    it('filters the nodes by one of the roles they have', async () => {
      await open({ engine: 'MONGODB', nodes: NODES })

      const roles = within(screen.getByLabelText('Filter Role')).getAllByRole('option')
      expect(roles.map((option) => option.getAttribute('label'))).toHaveLength(3)

      fireEvent.change(screen.getByLabelText('Filter Role'), {
        target: { value: roles[1]?.getAttribute('value') }
      })

      expect(hosts()).toHaveLength(1)
    })

    it('is in the saved order until a header is pressed, with every column sortable', async () => {
      await open({ engine: 'MONGODB', nodes: NODES })

      expect(hosts()).toEqual(['db10', 'db2', 'db9'])
      expect(sortableColumns(nodesTable())).toEqual(['Datacenter', 'Server', 'Addresses', 'Role'])
      expect(sortedColumns(nodesTable())).toEqual([])
    })

    it.each([
      ['Datacenter', ['db2', 'db9', 'db10'], ['db10', 'db9', 'db2']],
      ['Server', ['db10', 'db2', 'db9'], ['db9', 'db2', 'db10']],
      ['Addresses', ['db2', 'db9', 'db10'], ['db10', 'db9', 'db2']],
      // The role is ordered as it reads ("Arbiter", "Hidden member"), and the node without one comes last both ways.
      ['Role', ['db9', 'db2', 'db10'], ['db2', 'db9', 'db10']]
    ])('orders the nodes by %s, both ways, and gives the saved order back', async (words, ascending, descending) => {
      await open({ engine: 'MONGODB', nodes: NODES })

      pressHeader(nodesTable(), words)
      expect(hosts()).toEqual(ascending)
      pressHeader(nodesTable(), words)
      expect(hosts()).toEqual(descending)
      pressHeader(nodesTable(), words)
      expect(hosts()).toEqual(['db10', 'db2', 'db9'])
    })

    it('leaves the connection strings in the saved order', async () => {
      const saved = [
        connectionNode({ host: 'db10.example.test', port: 27_017, position: 0 }),
        connectionNode({ host: 'db2.example.test', port: 27_017, position: 1 })
      ]
      await open(
        { engine: 'MONGODB', nodes: NODES, accounts: [account(1)] },
        { DbAccountConnection: accountConnectionReply({}, { engine: 'MONGODB', topology: 'REPLICA_SET', nodes: saved }) }
      )
      pressHeader(nodesTable(), 'Addresses')
      expect(hosts()).toEqual(['db2', 'db9', 'db10'])

      fireEvent.click(screen.getByRole('button', { name: 'Show connection of user1' }))

      const strings = await screen.findByRole('region', { name: 'Connection strings' })
      expect(strings.textContent).toContain('db10.example.test,db2.example.test/')
    })

    it('asks the service for nothing', async () => {
      const { stub } = await open({ engine: 'MONGODB', nodes: NODES })

      pressHeader(nodesTable(), 'Addresses')

      expect(stub.calls).toHaveLength(1)
    })
  })

  it("names a role by its engine's label, and shows a role the engine lacks as it is saved", async () => {
    await open({
      engine: 'MONGODB',
      nodes: [node(1, { nodeRole: 'delayed' }), node(2, { nodeRole: 'primary' }), node(3, { nodeRole: 'witness' })]
    })

    const roles = within(screen.getByRole('table', { name: 'Instance nodes' }))
      .getAllByRole('row')
      .slice(2)
      .map((row) => within(row).getAllByRole('cell').at(-1)?.textContent)
    expect(roles).toEqual(['Delayed member', 'primary', 'witness'])
  })

  it('names the same saved role differently for another engine', async () => {
    await open({ engine: 'MYSQL', nodes: [node(1, { nodeRole: 'primary' }), node(2, { nodeRole: 'replica' })] })

    const table = within(screen.getByRole('table', { name: 'Instance nodes' }))
    expect(table.getByRole('cell', { name: 'Source' })).toBeInTheDocument()
    expect(table.getByRole('cell', { name: 'Replica' })).toBeInTheDocument()
  })

  it('lists the parameters as written, and no section for none', async () => {
    await open({ params: { retryWrites: true, maxPoolSize: 20, appName: 'qpanel', verify: false } })

    const section = screen.getByRole('region', { name: 'Parameters' })
    expect(within(section).getByText('retryWrites').nextElementSibling).toHaveTextContent('true')
    expect(within(section).getByText('maxPoolSize').nextElementSibling).toHaveTextContent('20')
    expect(within(section).getByText('appName').nextElementSibling).toHaveTextContent('qpanel')
    expect(within(section).getByText('verify').nextElementSibling).toHaveTextContent('false')
  })

  it('leaves out the parameters section when there are none', async () => {
    await open({ params: {} })

    expect(screen.queryByRole('region', { name: 'Parameters' })).not.toBeInTheDocument()
  })

  it('links to the edit form, and says nothing of a password it was never sent', async () => {
    const { container } = await open({ accounts: [account(1)] })

    expect(screen.getByRole('link', { name: 'Edit instance' })).toHaveAttribute('href', '/instances/ins-1/edit')
    expect(container.textContent).not.toContain(FAKE_PASSWORD)
  })

  it('says it is loading until the instance is read', async () => {
    stubGraphQL({ DbInstance: { pending: true } })
    await renderRoute('/instances/ins-1')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the instance…')
    expect(screen.getByRole('heading', { level: 1, name: 'Instance' })).toBeInTheDocument()
  })

  it.each([
    ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
    ['any other refusal', 'INTERNAL', INSTANCE_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no details', async (_label, code, sentence) => {
    stubGraphQL({ DbInstance: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/instances/ins-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Details' })).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the instance…')).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened', async () => {
    const { stub, router } = await open({}, { DbInstances: instancesPage([]), DatacenterOptions: datacenterOptionsPage([]) })

    fireEvent.click(screen.getByRole('link', { name: 'Instances' }))
    await screen.findByRole('table', { name: 'Instances' })
    await router.navigate({ to: '/instances/$id', params: { id: 'ins-1' } })
    await screen.findByRole('heading', { level: 1, name: 'Instance 1' })

    expect(stub.calls.filter((call) => call.operationName === 'DbInstance')).toHaveLength(2)
  })

  describe('deleting', () => {
    const openDelete = async (replies: GraphQLReplies) => {
      const rendered = await open({ accounts: [account(1)] }, replies)
      fireEvent.click(screen.getByRole('button', { name: 'Delete instance' }))

      return rendered
    }

    it('asks first, says what goes with the instance, and sends nothing when the admin cancels', async () => {
      const { stub } = await openDelete({})

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this instance?' })
      expect(dialog).toHaveTextContent(
        'Deleting this instance also deletes its nodes and its management accounts, with their stored passwords. This cannot be undone.'
      )
      await cancelDeletion(dialog, 'Delete instance')
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
    })

    it('deletes on confirmation and shows the list', async () => {
      const { stub, router } = await openDelete({
        DeleteDbInstance: { data: { deleteDbInstance: true } },
        DbInstances: instancesPage([]),
        DatacenterOptions: datacenterOptionsPage([])
      })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete instance' }))

      await screen.findByRole('table', { name: 'Instances' })
      expect(router.state.location.pathname).toBe('/instances')
      expect(stub.calls.find((call) => call.operationName === 'DeleteDbInstance')).toMatchObject({
        variables: { id: 'ins-1' },
        authorization: 'Bearer access:tok-1'
      })
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      await openDelete({
        DeleteDbInstance: [refusedWithCode('INTERNAL', 'x'), { data: { deleteDbInstance: true } }],
        DbInstances: instancesPage([]),
        DatacenterOptions: datacenterOptionsPage([])
      })
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete instance' }))
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Delete instance' }))
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete instance' }))

      await screen.findByRole('table', { name: 'Instances' })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it.each([
      ['an application database that still uses it', refusedWithCode('CONFLICT', 'a message of the service'), INSTANCE_IN_USE],
      ['an instance that is already gone', refusedWithCode('NOT_FOUND', 'x'), INSTANCE_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), INSTANCE_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, INSTANCE_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteDbInstance: false } }, INSTANCE_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the page', async (_label, reply, sentence) => {
      const { router } = await openDelete({ DeleteDbInstance: reply })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete instance' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/instances/ins-1')
    })
  })
})

describe('the management accounts of an instance', () => {
  it('says there are none yet', async () => {
    await open({ accounts: [] })

    const section = screen.getByRole('region', { name: 'Management accounts' })
    expect(within(section).getByText('No management accounts yet.')).toBeInTheDocument()
    expect(within(section).queryByRole('table')).not.toBeInTheDocument()
  })

  it('lists each account on one line: the user, what MongoDB adds, the roles, the password as text, the notes and the buttons', async () => {
    await open({
      engine: 'MONGODB',
      accounts: [
        account(1, {
          authDatabase: 'admin',
          roles: ['readWrite', 'custom'],
          knownRoles: ['readWrite'],
          unknownRoles: ['custom'],
          notes: 'for the app'
        }),
        account(2, { hasPassword: false, secretId: null })
      ]
    })

    const table = accountsTable()
    expect(columnsOf(table)).toEqual(['User', 'Roles', 'Password', 'Authentication database', 'Notes', 'Actions'])
    expect(sortableColumns(table)).toEqual(['User', 'Roles', 'Password', 'Authentication database', 'Notes'])
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    // No field of any kind in a line: nothing here is edited in place.
    expect(table.querySelector('tbody :is(input, textarea, select)')).toBeNull()

    const first = credentialRow('user1')
    expect(cellsOf(first)).toEqual(['user1', 'readWritecustomNot in the catalogue', MASK, 'admin', 'for the app', ''])
    expect(within(first).getByText('admin')).toHaveAttribute('title', 'admin')
    expect(within(first).getByText('for the app')).toHaveClass('italic')
    expect(passwordText('user1')).toBe(MASK)
    expect(buttonsOf(first)).toEqual([
      'Show password of user1',
      'Copy password of user1',
      'Show connection of user1',
      'Edit account user1',
      'Delete account user1'
    ])
    expectOn(within(first).getByRole('button', { name: 'Show password of user1' }))
    expectOn(within(first).getByRole('button', { name: 'Copy password of user1' }))
    expectIconButton(within(first).getByRole('button', { name: 'Edit account user1' }), 'Edit account', IconPen)
    expectIconButton(within(first).getByRole('button', { name: 'Delete account user1' }), 'Delete account', IconTrash)
    expectIconButton(screen.getByRole('link', { name: 'Edit instance' }), 'Edit instance', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete instance' }), 'Delete instance', IconTrash)
    expectIconButton(screen.getByRole('button', { name: 'Add account' }), 'Add account', IconPlus)

    const second = credentialRow('user2')
    expect(cellsOf(second)).toEqual(['user2', '—', 'No password stored', '—', '—', ''])
    expectOff(within(second).getByRole('button', { name: 'Show password of user2' }))
    expectOff(within(second).getByRole('button', { name: 'Copy password of user2' }))
    expect(within(second).queryByRole('list')).not.toBeInTheDocument()
  })

  it('gives MySQL accounts a column for the host part, with a dash for one without, and no notes column where none has any', async () => {
    await open({ engine: 'MYSQL', accounts: [account(1, { hostPattern: '10.0.%' }), account(2, { hostPattern: null })] })

    expect(columnsOf(accountsTable())).toEqual(['User', 'Roles', 'Password', 'Host part', 'Actions'])
    expect(cellsOf(credentialRow('user1'))[3]).toBe('10.0.%')
    expect(cellsOf(credentialRow('user2'))[3]).toBe('—')
  })

  it.each(['POSTGRES', 'REDIS'])(
    'gives %s accounts neither of the two columns, whatever the service answers',
    async (engine) => {
      await open({ engine, accounts: [account(1, { authDatabase: 'admin', hostPattern: '10.0.%' })] })

      expect(columnsOf(accountsTable())).toEqual(['User', 'Roles', 'Password', 'Actions'])
    }
  )

  it('lists the roles, and warns about each one the catalogue does not know', async () => {
    await open({
      engine: 'MONGODB',
      accounts: [
        account(1, { roles: ['readWrite', 'custom', 'other'], knownRoles: ['readWrite'], unknownRoles: ['custom', 'other'] })
      ]
    })

    const roles = within(credentialRow('user1')).getByRole('list', { name: 'Roles of user1' })
    const items = within(roles).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'readWrite',
      'customNot in the catalogue',
      'otherNot in the catalogue'
    ])
    expect(within(roles).queryByRole('button')).not.toBeInTheDocument()
    // Side by side on one line, as far as whole chips fit, and all said by the line's tooltip.
    expect(roles).toHaveClass('flex')
    expect(roles).not.toHaveClass('flex-col')
    expect(roles.parentElement?.parentElement).toHaveAttribute(
      'title',
      'readWrite, custom (not in the catalogue), other (not in the catalogue)'
    )
  })

  it('reveals the password of an account on request, and nothing else is asked for it', async () => {
    const { stub } = await open({ accounts: [account(1)] }, { RevealSecret: { data: { revealSecret: FAKE_PASSWORD } } })

    fireEvent.click(screen.getByRole('button', { name: 'Show password of user1' }))

    await waitFor(() => {
      expect(passwordText('user1')).toBe(FAKE_PASSWORD)
    })
    expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance', 'RevealSecret'])
    expect(stub.calls[1]?.variables).toStrictEqual({ id: 'sec-1' })
  })

  it('has a Connection button for each account, which opens the panel of that account, masked', async () => {
    const { stub } = await open(
      { accounts: [account(1), account(2)] },
      { DbAccountConnection: accountConnectionReply({ id: 'acc-2', username: 'user2' }) }
    )
    expect(screen.getAllByRole('button', { name: /^Show connection of/ })).toHaveLength(2)

    fireEvent.click(within(credentialRow('user2')).getByRole('button', { name: 'Show connection of user2' }))

    const panel = await screen.findByRole('region', { name: 'Connection of user2' })
    // A line of its own under the account, across the whole table.
    expect(panel.closest('tr')?.previousElementSibling).toBe(credentialRow('user2'))
    expect(panel.closest('td')).toHaveAttribute('colspan', String(columnsOf(accountsTable()).length))
    expect(await within(panel).findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance', 'DbAccountConnection'])
    expect(stub.calls[1]?.variables).toStrictEqual({ id: 'acc-2' })
    expect(panel.textContent).toContain('********')
    expect(panel.textContent).not.toContain(FAKE_PASSWORD)
  })

  describe('sorting them', () => {
    const MIXED = [
      account(1, { username: 'beta', authDatabase: 'two', roles: ['write'] }),
      account(2, { username: 'alpha', notes: 'zulu', secretId: null, hasPassword: false }),
      account(3, { username: 'gamma', authDatabase: 'one', roles: ['read'], notes: 'echo' })
    ]

    const usernames = () =>
      within(accountsTable())
        .getAllByRole('rowheader')
        .map((cell) => cell.textContent)

    it('keeps the order of the service until a header is pressed', async () => {
      await open({ engine: 'MONGODB', accounts: MIXED })

      expect(usernames()).toEqual(['beta', 'alpha', 'gamma'])
      expect(sortedColumns(accountsTable())).toEqual([])
    })

    it.each([
      ['User', ['alpha', 'beta', 'gamma']],
      // A missing value comes last.
      ['Authentication database', ['gamma', 'beta', 'alpha']],
      ['Roles', ['gamma', 'beta', 'alpha']],
      // The ones with no password first.
      ['Password', ['alpha', 'beta', 'gamma']],
      ['Notes', ['gamma', 'alpha', 'beta']]
    ])('sorts the lines by %s', async (header, order) => {
      await open({ engine: 'MONGODB', accounts: MIXED })

      pressHeader(accountsTable(), header)

      expect(usernames()).toEqual(order)
      expect(sortedColumns(accountsTable())).toEqual([[header, '▲', 'ascending']])
    })

    it('sorts the lines by the host part of MySQL accounts', async () => {
      await open({
        engine: 'MYSQL',
        accounts: [account(1, { hostPattern: null }), account(2, { hostPattern: '10.0.2.%' }), account(3, { hostPattern: '%' })]
      })

      pressHeader(accountsTable(), 'Host part')

      expect(usernames()).toEqual(['user3', 'user2', 'user1'])
    })

    it('stays up when the column it sorts by goes: the last note is removed', async () => {
      await open(
        {},
        {
          UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } },
          DbInstance: [
            instanceDetail(1, { accounts: [account(1, { notes: 'only' }), account(2)] }),
            instanceDetail(1, { accounts: [account(1), account(2)] })
          ]
        }
      )
      pressHeader(accountsTable(), 'Notes')
      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))
      fill('Notes', '')

      press('Save account')

      await waitFor(() => {
        expect(columnsOf(accountsTable())).toEqual(['User', 'Roles', 'Password', 'Actions'])
      })
      expect(usernames()).toEqual(['user1', 'user2'])
    })
  })

  describe('adding an account', () => {
    const openAdd = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
      const rendered = await open(overrides, replies)
      fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
      await screen.findByLabelText('Username')
      expect(screen.getByLabelText('Username')).toHaveFocus()

      return rendered
    }

    it('opens a form with a username, roles, a password and notes, and only the fields of the engine', async () => {
      await openAdd()

      for (const label of ['Username', 'Password', 'Notes']) expect(screen.getByLabelText(label)).toHaveValue('')
      expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'off')
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'Optional. It is stored encrypted and can be revealed later.'
      )
      expect(screen.queryByLabelText('Authentication database')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Host part')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Remove password|Keep password/ })).not.toBeInTheDocument()
      expect(screen.getByText('No roles.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save new account' })).toBeInTheDocument()
      expectPasswordToggle(screen.getByLabelText('Password'), 'account password')
    })

    it('asks for the authentication database of a MongoDB instance only, and the host part of a MySQL one only', async () => {
      await openAdd({ engine: 'MONGODB' })
      expect(screen.getByLabelText('Authentication database')).toBeInTheDocument()
      expect(screen.queryByLabelText('Host part')).not.toBeInTheDocument()
    })

    it('asks for the host part of a MySQL instance', async () => {
      await openAdd({ engine: 'MYSQL' })
      expect(screen.getByLabelText('Host part')).toBeInTheDocument()
      expect(screen.queryByLabelText('Authentication database')).not.toBeInTheDocument()
    })

    it('closes the form on Cancel, and sends nothing', async () => {
      const { stub } = await openAdd()

      expectSaveButton(screen.getByRole('button', { name: 'Save new account' }), 'Save new account')
      expectFormCross(screen.getByRole('button', { name: 'Cancel account form' }), 'Cancel account form')
      expectIconButton(screen.getByRole('button', { name: 'Add role' }), 'Add role', IconPlus)
      fireEvent.click(screen.getByRole('button', { name: 'Cancel account form' }))

      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
    })

    it('asks for a username, and sends nothing', async () => {
      const { stub } = await openAdd()

      press('Save new account')

      expect(await screen.findByText('Enter the username.')).toBeInTheDocument()
      expect(screen.getByLabelText('Username')).toBeInvalid()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
    })

    it('holds the host part of a MySQL account to its characters', async () => {
      await openAdd({ engine: 'MYSQL' })
      fill('Username', 'app')
      fill('Host part', "a'b")

      press('Save new account')

      expect(await screen.findByText('Use letters, digits and . : / % _ - only.')).toBeInTheDocument()
      expect(screen.getByLabelText('Host part')).toBeInvalid()
    })

    it('sends the account without a password key when none is typed, then shows the instance as it is now', async () => {
      const { stub } = await openAdd(
        { accounts: [] },
        {
          CreateDbAccount: { data: { createDbAccount: { id: 'acc-9' } } },
          DbInstance: [instanceDetail(1), instanceDetail(1, { accounts: [account(9, { username: 'app' })] })]
        }
      )

      fill('Username', '  app  ')
      fill('Notes', '  a note  ')
      press('Save new account')

      expect(await screen.findByRole('rowheader', { name: 'app' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      const call = stub.calls.find((candidate) => candidate.operationName === 'CreateDbAccount')
      expect(call).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
      expect(call?.variables).toStrictEqual({
        input: { idDbInstance: 'ins-1', username: 'app', authDatabase: null, hostPattern: null, notes: 'a note', roles: [] }
      })
      expect(stub.calls.filter((candidate) => candidate.operationName === 'DbInstance')).toHaveLength(2)
    })

    it('sends the password exactly as typed, and the fields of the engine', async () => {
      const { stub } = await openAdd({ engine: 'MONGODB' }, { CreateDbAccount: { data: { createDbAccount: { id: 'acc-9' } } } })

      fill('Username', 'app')
      fill('Authentication database', ' admin ')
      fill('Password', `  ${FAKE_PASSWORD}  `)
      press('Save new account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbAccount')
      })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbAccount')?.variables).toStrictEqual({
        input: {
          idDbInstance: 'ins-1',
          username: 'app',
          authDatabase: 'admin',
          hostPattern: null,
          notes: null,
          roles: [],
          password: `  ${FAKE_PASSWORD}  `
        }
      })
    })

    it('sends the host part of a MySQL account, and null for the authentication database', async () => {
      const { stub } = await openAdd({ engine: 'MYSQL' }, { CreateDbAccount: { data: { createDbAccount: { id: 'acc-9' } } } })

      fill('Username', 'app')
      fill('Host part', ' 10.0.% ')
      press('Save new account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbAccount')
      })
      expect(stub.calls.find((call) => call.operationName === 'CreateDbAccount')?.variables).toMatchObject({
        input: { authDatabase: null, hostPattern: '10.0.%' }
      })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', ACCOUNT_REFUSED],
      ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
      ['any other refusal', 'INTERNAL', ACCOUNT_SAVE_UNAVAILABLE],
      ['a conflict', 'CONFLICT', ACCOUNT_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, keeps the form, and empties the password', async (_label, code, sentence) => {
      await openAdd({}, { CreateDbAccount: refusedWithCode(code, 'a message of the service') })
      fill('Username', 'app')
      fill('Password', FAKE_PASSWORD)

      press('Save new account')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Username')).toHaveValue('app')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expectSaveOn(screen.getByRole('button', { name: 'Save new account' }))
    })

    it('says its own sentence when the service cannot be reached, and drops it when the next try works', async () => {
      await openAdd({}, { CreateDbAccount: [{ networkError: 'offline' }, { data: { createDbAccount: { id: 'acc-9' } } }] })
      fill('Username', 'app')

      press('Save new account')
      expect(await screen.findByRole('alert')).toHaveTextContent(ACCOUNT_SAVE_UNAVAILABLE)
      press('Save new account')

      await waitFor(() => {
        expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    describe('the roles', () => {
      const roleList = () => within(screen.getByRole('list', { name: 'Roles of this account' }))

      it('adds one from the catalogue of the engine, without the ones already listed', async () => {
        await openAdd({ engine: 'MONGODB' })
        expect(within(screen.getByLabelText('Add a role from the catalogue')).getAllByRole('option')[1]?.textContent).toBe(
          'read'
        )

        fireEvent.change(screen.getByLabelText('Add a role from the catalogue'), { target: { value: 'readWrite' } })

        expect(
          roleList()
            .getAllByRole('listitem')
            .map((item) => item.textContent)
        ).toEqual(['readWrite'])
        expect(
          within(screen.getByLabelText('Add a role from the catalogue')).queryByRole('option', { name: 'readWrite' })
        ).not.toBeInTheDocument()
        expect(screen.queryByText('No roles.')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Add a role from the catalogue')).toHaveValue('')
      })

      it('offers the catalogue of the engine of the instance, not another', async () => {
        await openAdd({ engine: 'MYSQL' })

        const options = within(screen.getByLabelText('Add a role from the catalogue'))
          .getAllByRole('option')
          .map((option) => option.textContent)
        expect(options).toContain('SELECT')
        expect(options).not.toContain('readWrite')
      })

      it('puts Add role level with the input of its field, not under its message', async () => {
        await openAdd({ engine: 'MONGODB' })

        const button = screen.getByRole('button', { name: 'Add role' })
        expect(button.parentElement).toHaveClass('mt-6')
        expect(button.parentElement?.parentElement).toHaveClass('items-start')
        expect(button.parentElement?.parentElement).toContainElement(screen.getByLabelText('Add another role'))
      })

      it('adds a free role from the field, trimmed, and warns that the catalogue does not know it', async () => {
        await openAdd({ engine: 'MONGODB' })

        fill('Add another role', '  somethingNew  ')
        press('Add role')

        expect(
          roleList()
            .getAllByRole('listitem')
            .map((item) => item.textContent)
        ).toEqual(['somethingNewNot in the catalogue'])
        expect(screen.getByLabelText('Add another role')).toHaveValue('')
      })

      it('does not warn about a role of the catalogue added by hand', async () => {
        await openAdd({ engine: 'MONGODB' })

        fill('Add another role', 'dbAdmin')
        press('Add role')

        expect(
          roleList()
            .getAllByRole('listitem')
            .map((item) => item.textContent)
        ).toEqual(['dbAdmin'])
      })

      it('adds the role on Enter, and saves nothing', async () => {
        const { stub } = await openAdd({ engine: 'MONGODB' })

        fill('Add another role', 'custom')
        // `fireEvent` answers false when the handler cancelled the event: Enter must not submit the form around the field.
        expect(fireEvent.keyDown(screen.getByLabelText('Add another role'), { key: 'Enter' })).toBe(false)

        expect(roleList().getAllByRole('listitem')).toHaveLength(1)
        expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
      })

      it('ignores a key that is not Enter', async () => {
        await openAdd({ engine: 'MONGODB' })

        fill('Add another role', 'custom')
        expect(fireEvent.keyDown(screen.getByLabelText('Add another role'), { key: 'a' })).toBe(true)

        expect(screen.queryByRole('list', { name: 'Roles of this account' })).not.toBeInTheDocument()
        expect(screen.getByLabelText('Add another role')).toHaveValue('custom')
      })

      it.each([
        ['blank', '   ', 'Enter a role.'],
        ['too long', 'r'.repeat(501), 'A role is at most 500 characters.']
      ])('says why a role that is %s is refused, and keeps what was typed', async (_label, text, sentence) => {
        await openAdd({ engine: 'MONGODB' })

        fill('Add another role', text)
        press('Add role')

        expect(await screen.findByText(sentence)).toBeInTheDocument()
        expect(screen.getByLabelText('Add another role')).toBeInvalid()
        expect(screen.getByLabelText('Add another role')).toHaveValue(text)
        expect(screen.getByText('No roles.')).toBeInTheDocument()
      })

      it('says a role is already listed, and clears the sentence when a role is removed', async () => {
        await openAdd({ engine: 'MONGODB' })
        fill('Add another role', 'custom')
        press('Add role')

        fill('Add another role', 'custom')
        press('Add role')
        expect(await screen.findByText('This role is already listed.')).toBeInTheDocument()

        expectIconButton(screen.getByRole('button', { name: 'Remove role custom' }), 'Remove role', IconTrash)
        fireEvent.click(screen.getByRole('button', { name: 'Remove role custom' }))

        expect(screen.queryByText('This role is already listed.')).not.toBeInTheDocument()
        expect(screen.getByText('No roles.')).toBeInTheDocument()
      })

      it('clears a sentence when the next role is added', async () => {
        await openAdd({ engine: 'MONGODB' })
        press('Add role')
        expect(await screen.findByText('Enter a role.')).toBeInTheDocument()

        fill('Add another role', 'custom')
        press('Add role')

        expect(screen.queryByText('Enter a role.')).not.toBeInTheDocument()
      })

      // Ninety-nine roles come with the account: typing them in one at a time redraws the growing list each time.
      it('refuses the hundred and first role', async () => {
        const roles = Array.from({ length: 99 }, (_, index) => `role${String(index)}`)
        await open({ engine: 'MONGODB', accounts: [account(1, { roles })] })
        fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))
        await screen.findByLabelText('Username')
        fill('Add another role', 'the-hundredth')
        press('Add role')
        expect(screen.queryByText('An account has at most 100 roles.')).not.toBeInTheDocument()

        fill('Add another role', 'one-more')
        press('Add role')

        expect(await screen.findByText('An account has at most 100 roles.')).toBeInTheDocument()
        expect(roleList().getAllByRole('listitem')).toHaveLength(100)
      })

      it('removes the role that is asked, and keeps the order of the others', async () => {
        await openAdd({ engine: 'MONGODB' })
        for (const role of ['a-role', 'b-role', 'c-role']) {
          fill('Add another role', role)
          press('Add role')
        }

        fireEvent.click(screen.getByRole('button', { name: 'Remove role b-role' }))

        expect(
          roleList()
            .getAllByRole('listitem')
            .map((item) => item.textContent)
        ).toEqual(['a-roleNot in the catalogue', 'c-roleNot in the catalogue'])
      })

      it('sends the roles in order', async () => {
        const { stub } = await openAdd(
          { engine: 'MONGODB' },
          { CreateDbAccount: { data: { createDbAccount: { id: 'acc-9' } } } }
        )
        fill('Username', 'app')
        fireEvent.change(screen.getByLabelText('Add a role from the catalogue'), { target: { value: 'dbAdmin' } })
        fill('Add another role', 'custom')
        press('Add role')
        press('Save new account')

        await waitFor(() => {
          expect(stub.calls.map((call) => call.operationName)).toContain('CreateDbAccount')
        })
        expect(stub.calls.find((call) => call.operationName === 'CreateDbAccount')?.variables).toMatchObject({
          input: { roles: ['dbAdmin', 'custom'] }
        })
      })
    })
  })

  describe('editing an account', () => {
    const SAVED = account(1, {
      authDatabase: 'admin',
      roles: ['readWrite', 'custom'],
      knownRoles: ['readWrite'],
      unknownRoles: ['custom'],
      notes: 'for the app'
    })

    const openEdit = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
      const rendered = await open({ engine: 'MONGODB', accounts: [SAVED, account(2)], ...overrides }, replies)
      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))
      await screen.findByLabelText('Username')

      return rendered
    }

    it('fills the form with the account, and never with its password', async () => {
      await openEdit()

      expect(screen.getByLabelText('Username')).toHaveValue('user1')
      expect(screen.getByLabelText('Authentication database')).toHaveValue('admin')
      expect(screen.getByLabelText('Notes')).toHaveValue('for the app')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'A password is stored. Leave this empty to keep it, or type a new one.'
      )
      expect(screen.getByRole('button', { name: 'Remove password' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save account' })).toBeInTheDocument()
      expect(screen.getByRole('list', { name: 'Roles of this account' })).toHaveTextContent('readWrite')
      expect(screen.getByRole('list', { name: 'Roles of this account' })).toHaveTextContent('customNot in the catalogue')
      // Side by side in the form too, wrapping, each with a button of its own.
      expect(screen.getByRole('list', { name: 'Roles of this account' })).toHaveClass('flex-wrap')
    })

    it('puts the form across the table, in place of the line of that account only', async () => {
      await openEdit()

      expect(screen.queryByRole('rowheader', { name: 'user1' })).not.toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Password of user1' })).not.toBeInTheDocument()
      expect(screen.getByRole('rowheader', { name: 'user2' })).toBeInTheDocument()
      expect(screen.getByLabelText('Username').closest('td')).toHaveAttribute(
        'colspan',
        String(columnsOf(accountsTable()).length)
      )
    })

    it('drops a revealed password with the line it takes the place of', async () => {
      await open({ accounts: [account(1)] }, { RevealSecret: { data: { revealSecret: FAKE_PASSWORD } } })
      fireEvent.click(screen.getByRole('button', { name: 'Show password of user1' }))
      await waitFor(() => {
        expect(passwordText('user1')).toBe(FAKE_PASSWORD)
      })

      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))
      expect(document.body.innerHTML).not.toContain(FAKE_PASSWORD)
      fireEvent.click(screen.getByRole('button', { name: 'Cancel account form' }))

      expect(passwordText('user1')).toBe(MASK)
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openEdit()

      fireEvent.click(screen.getByRole('button', { name: 'Cancel account form' }))

      expect(screen.getByRole('rowheader', { name: 'user1' })).toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
    })

    it('leaves the form of the other editor behind when another account is opened', async () => {
      await openEdit()

      fireEvent.click(screen.getByRole('button', { name: 'Edit account user2' }))

      expect(await screen.findByRole('rowheader', { name: 'user1' })).toBeInTheDocument()
      expect(screen.getAllByLabelText('Username')).toHaveLength(1)
      expect(screen.getByLabelText('Username')).toHaveValue('user2')
    })

    it('keeps the stored password by sending no password key when none is typed', async () => {
      const { stub } = await openEdit({}, { UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } } })

      fill('Username', 'renamed')
      press('Save account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbAccount')
      })
      const call = stub.calls.find((candidate) => candidate.operationName === 'UpdateDbAccount')
      expect(call).toMatchObject({ authorization: 'Bearer access:tok-1' })
      expect(call?.variables).toStrictEqual({
        id: 'acc-1',
        input: {
          username: 'renamed',
          authDatabase: 'admin',
          hostPattern: null,
          notes: 'for the app',
          roles: ['readWrite', 'custom']
        }
      })
      expect('password' in ((call?.variables.input as object) ?? {})).toBe(false)
    })

    it('sends a typed password as the new one', async () => {
      const { stub } = await openEdit({}, { UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } } })

      fill('Password', FAKE_PASSWORD)
      press('Save account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbAccount')
      })
      expect(stub.calls.find((call) => call.operationName === 'UpdateDbAccount')?.variables).toMatchObject({
        input: { password: FAKE_PASSWORD }
      })
    })

    it('sends null to remove the password, hiding the field until the admin changes their mind', async () => {
      const { stub } = await openEdit({}, { UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } } })
      expectOnLineOf(screen.getByRole('button', { name: 'Remove password' }), screen.getByLabelText('Password'))

      fireEvent.click(screen.getByRole('button', { name: 'Remove password' }))

      expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('The password will be removed when you save.')
      expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()

      press('Save account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbAccount')
      })
      expect(stub.calls.find((call) => call.operationName === 'UpdateDbAccount')?.variables).toMatchObject({
        input: { password: null }
      })
    })

    it('sends null even when a password was typed before the removal was asked', async () => {
      const { stub } = await openEdit({}, { UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } } })
      fill('Password', FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Remove password' }))
      press('Save account')

      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbAccount')
      })
      expect(JSON.stringify(stub.calls.find((call) => call.operationName === 'UpdateDbAccount')?.variables)).not.toContain(
        FAKE_PASSWORD
      )
    })

    it('goes back to keeping the password when the admin changes their mind', async () => {
      const { stub } = await openEdit({}, { UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } } })
      fireEvent.click(screen.getByRole('button', { name: 'Remove password' }))

      fireEvent.click(screen.getByRole('button', { name: 'Keep password' }))

      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Remove password' })).toBeInTheDocument()
      press('Save account')
      await waitFor(() => {
        expect(stub.calls.map((call) => call.operationName)).toContain('UpdateDbAccount')
      })
      expect(
        'password' in (stub.calls.find((call) => call.operationName === 'UpdateDbAccount')?.variables.input as object)
      ).toBe(false)
    })

    it('offers no removal for an account without a password, and a different hint', async () => {
      await open({ engine: 'MONGODB', accounts: [account(1, { hasPassword: false, secretId: null })] })
      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))

      expect(await screen.findByLabelText('Password')).toHaveAccessibleDescription(
        'Optional. It is stored encrypted and can be revealed later.'
      )
      expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    })

    it('shows the account as it is now once saved, with the form closed', async () => {
      await openEdit(
        {},
        {
          UpdateDbAccount: { data: { updateDbAccount: { id: 'acc-1' } } },
          DbInstance: [
            instanceDetail(1, { engine: 'MONGODB', accounts: [SAVED] }),
            instanceDetail(1, { engine: 'MONGODB', accounts: [account(1, { username: 'renamed' })] })
          ]
        }
      )

      press('Save account')

      expect(await screen.findByRole('rowheader', { name: 'renamed' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', ACCOUNT_REFUSED],
      ['an account that is gone', 'NOT_FOUND', ACCOUNT_GONE],
      ['any other refusal', 'INTERNAL', ACCOUNT_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, keeps the form, and empties the password', async (_label, code, sentence) => {
      await openEdit({}, { UpdateDbAccount: refusedWithCode(code, 'a message of the service') })
      fill('Password', FAKE_PASSWORD)

      press('Save account')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByLabelText('Username')).toHaveValue('user1')
    })

    it('shows the host part of a MySQL account in the form', async () => {
      await open({ engine: 'MYSQL', accounts: [account(1, { hostPattern: '10.0.%' })] })
      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))

      expect(await screen.findByLabelText('Host part')).toHaveValue('10.0.%')
      expect(screen.queryByLabelText('Authentication database')).not.toBeInTheDocument()
    })

    it('starts with blank fields where the account has none', async () => {
      await open({ engine: 'MONGODB', accounts: [account(1, { authDatabase: null, notes: null })] })
      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))

      expect(await screen.findByLabelText('Authentication database')).toHaveValue('')
      expect(screen.getByLabelText('Notes')).toHaveValue('')
    })
  })

  describe('deleting an account', () => {
    const openDelete = async (replies: GraphQLReplies) => {
      const rendered = await open({ accounts: [account(1), account(2)] }, replies)
      fireEvent.click(screen.getByRole('button', { name: 'Delete account user1' }))

      return rendered
    }

    it('asks first, says the password goes with it, and sends nothing when the admin cancels', async () => {
      const { stub } = await openDelete({})

      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this account?' })
      expect(dialog).toHaveTextContent('The account and its stored password will be deleted. This cannot be undone.')
      await cancelDeletion(dialog, 'Delete account')
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance'])
    })

    it('deletes on confirmation and shows the instance as it is now', async () => {
      const { stub } = await openDelete({
        DeleteDbAccount: { data: { deleteDbAccount: true } },
        DbInstance: [instanceDetail(1, { accounts: [account(1), account(2)] }), instanceDetail(1, { accounts: [account(2)] })]
      })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete account' }))

      await waitFor(() => {
        expect(screen.queryByRole('rowheader', { name: 'user1' })).not.toBeInTheDocument()
      })
      expect(screen.getByRole('rowheader', { name: 'user2' })).toBeInTheDocument()
      expect(stub.calls.map((call) => call.operationName)).toEqual(['DbInstance', 'DeleteDbAccount', 'DbInstance'])
      expect(stub.calls[1]).toMatchObject({ variables: { id: 'acc-1' }, authorization: 'Bearer access:tok-1' })
    })

    it.each([
      ['an account that is already gone', refusedWithCode('NOT_FOUND', 'a message of the service'), ACCOUNT_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), ACCOUNT_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, ACCOUNT_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteDbAccount: false } }, ACCOUNT_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s', async (_label, reply, sentence) => {
      await openDelete({ DeleteDbAccount: reply })

      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete account' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    })

    it('drops the sentence when the admin opens the editor of that account', async () => {
      await openDelete({ DeleteDbAccount: refusedWithCode('INTERNAL', 'x') })
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete account' }))
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Edit account user1' }))

      await screen.findByLabelText('Username')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('drops the sentence when a later delete works, though the page still lists the account', async () => {
      const { stub } = await openDelete({
        DeleteDbAccount: [refusedWithCode('INTERNAL', 'x'), { data: { deleteDbAccount: true } }]
      })
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete account' }))
      await screen.findByRole('alert')

      fireEvent.click(screen.getByRole('button', { name: 'Delete account user1' }))
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete account' }))

      await waitFor(() => {
        expect(stub.calls.filter((call) => call.operationName === 'DeleteDbAccount')).toHaveLength(2)
      })
      await waitFor(() => {
        expect(stub.calls.filter((call) => call.operationName === 'DbInstance')).toHaveLength(2)
      })
      expect(screen.getByRole('rowheader', { name: 'user1' })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
