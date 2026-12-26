import { MASK } from '@axiumine/qpanel-common/connection/types'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash, IconUserPlus } from '@/components/ui/icons'
import {
  DATABASE_DELETE_UNAVAILABLE,
  DATABASE_GONE,
  DATABASE_NAME_TAKEN,
  DATABASE_REFUSED,
  DATABASE_SAVE_UNAVAILABLE,
  USER_DELETE_UNAVAILABLE,
  USER_GONE,
  USER_NAME_TAKEN,
  USER_REFUSED,
  USER_SAVE_UNAVAILABLE
} from '@/databases/messages'
import {
  DATABASE_NAME_HINT,
  DATABASE_NAME_REQUIRED,
  REDIS_CLUSTER_HINT,
  REDIS_CLUSTER_MESSAGE,
  REDIS_INDEX_MESSAGE
} from '@/databases/schemas'
import { INSTANCE_GONE } from '@/instances/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { MONGODB, userConnectionReply } from '../helpers/connection'
import { buttonsOf, cellsOf, columnsOf, credentialRow, passwordText } from '../helpers/credentials'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import {
  expectDeleteAnswers,
  expectFormCross,
  expectIconButton,
  expectOff,
  expectOn,
  expectPasswordToggle,
  expectSaveButton
} from '../helpers/icons'
import { appDatabase, appUser, FAKE_PASSWORD, instanceDetail, usingSubdomain } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { pressHeader, sortableColumns, sortedColumns } from '../helpers/sorting'
import { findErrorToast } from '../helpers/toasts'

const open = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}, after?: Record<string, unknown>) => {
  const stub = stubGraphQL({
    DbInstance: after === undefined ? instanceDetail(1, overrides) : [instanceDetail(1, overrides), instanceDetail(1, after)],
    ...replies
  })
  const rendered = await renderRoute('/instances/ins-1')
  await screen.findByRole('heading', { level: 1, name: 'Instance 1' })

  return { stub, ...rendered }
}

const section = () => within(screen.getByRole('region', { name: 'Application databases' }))
const databaseCard = (name: string) => section().getByRole('heading', { level: 3, name }).closest('li') as HTMLElement
const userRow = (username: string) => credentialRow(username, section())
const usersOf = (database: string) => section().getByRole('table', { name: `Users of ${database}` })
const confirm = async (title: string) => {
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: title })).getByRole('button', {
      name: `Delete ${title.slice('Delete this '.length, -1)}`
    })
  )
}

const SHOP = appDatabase(1, [appUser(1), appUser(2, { hasPassword: false, secretId: null })])

describe('the application databases of an instance', () => {
  describe('what they show', () => {
    it('says there are none yet, and offers to add one', async () => {
      await open()

      expect(section().getByRole('heading', { level: 2, name: 'Application databases' })).toBeInTheDocument()
      expect(section().getByText('No application databases yet.')).toBeInTheDocument()
      expect(section().queryByRole('list')).not.toBeInTheDocument()
      expect(section().getByRole('button', { name: 'Add database' })).toBeInTheDocument()
      expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
    })

    it('hangs below the management accounts', async () => {
      await open()

      const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

      expect(headings.indexOf('Application databases')).toBeGreaterThan(headings.indexOf('Management accounts'))
    })

    it('lists each database by name, with its users under it', async () => {
      await open({ appDatabases: [SHOP, appDatabase(2, [])] })
      const list = section().getByRole('list', { name: 'Instance databases' })

      expect(within(list).getByRole('heading', { level: 3, name: 'shop1' })).toBeInTheDocument()
      expect(within(list).getByRole('heading', { level: 3, name: 'shop2' })).toBeInTheDocument()
      expect(within(databaseCard('shop1')).getByRole('table', { name: 'Users of shop1' })).toBeInTheDocument()
      expect(within(databaseCard('shop2')).getByText('No users.')).toBeInTheDocument()
      expect(within(databaseCard('shop2')).queryByRole('table')).not.toBeInTheDocument()
    })

    it('says under each name which subdomains use the database, each a link to the page of its domain', async () => {
      const using = [
        usingSubdomain(7),
        usingSubdomain(8, { fqdn: 'api.xn--mller-kva.de', unicodeFqdn: 'api.müller.de' }),
        // Two subdomains of one domain are two links to it.
        usingSubdomain(9, { idDomain: 'dom-7' })
      ]
      await open({ appDatabases: [appDatabase(1, [appUser(1)], { subdomains: using }), appDatabase(2, [])] })
      const card = within(databaseCard('shop1'))

      expect(card.getByRole('heading', { level: 4, name: 'Used by' })).toBeInTheDocument()
      const list = card.getByRole('list', { name: 'Subdomains using shop1' })
      const links = within(list).getAllByRole('link')
      expect(links.map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('title')])).toStrictEqual([
        ['www.site7.example.test', '/domains/dom-7', null],
        ['api.müller.de', '/domains/dom-8', 'api.xn--mller-kva.de'],
        ['www.site9.example.test', '/domains/dom-7', null]
      ])
      expect(within(list).getAllByRole('listitem')).toHaveLength(3)
      expect(card.queryByText('No subdomain.')).not.toBeInTheDocument()
      // Between the line of the name and the users.
      const usedBy = list.parentElement as HTMLElement
      expect(usedBy.previousElementSibling).toBe(databaseCard('shop1').firstElementChild)
      expect(usedBy.nextElementSibling).toContainElement(card.getByRole('table', { name: 'Users of shop1' }))
    })

    it('says that no subdomain uses a database that none uses, whether it has users or not', async () => {
      await open({ appDatabases: [SHOP, appDatabase(2, [])] })

      for (const name of ['shop1', 'shop2']) {
        const card = within(databaseCard(name))
        expect(card.getByRole('heading', { level: 4, name: 'Used by' })).toBeInTheDocument()
        expect(card.getByText('No subdomain.')).toBeInTheDocument()
        expect(card.queryByRole('list', { name: `Subdomains using ${name}` })).not.toBeInTheDocument()
        expect(card.queryByRole('link')).not.toBeInTheDocument()
      }
    })

    it('offers the actions of each database as icons, named after it', async () => {
      await open({ appDatabases: [SHOP] })
      const card = within(databaseCard('shop1'))

      expectIconButton(card.getByRole('button', { name: 'Rename database shop1' }), 'Rename database', IconPen)
      expectIconButton(card.getByRole('button', { name: 'Delete database shop1' }), 'Delete database', IconTrash)
      expectIconButton(section().getByRole('button', { name: 'Add database' }), 'Add database', IconPlus)
      expectIconButton(section().getByRole('button', { name: 'Add user to shop1' }), 'Add user', IconUserPlus)
      expectIconButton(section().getByRole('button', { name: 'Edit user app1' }), 'Edit user', IconPen)
      expectIconButton(section().getByRole('button', { name: 'Delete user app1' }), 'Delete user', IconTrash)
    })

    it('puts the button that adds a user at the top right of the database it adds one to, before the other two', async () => {
      await open({ appDatabases: [SHOP] })
      const card = within(databaseCard('shop1'))
      const add = card.getByRole('button', { name: 'Add user to shop1' })
      const buttons = add.parentElement as HTMLElement

      expect([...buttons.children].map((button) => button.getAttribute('aria-label'))).toEqual([
        'Add user to shop1',
        'Rename database shop1',
        'Delete database shop1'
      ])
      // The buttons close the line of the name, which is the first of the card.
      const head = buttons.parentElement as HTMLElement
      expect(head).toHaveClass('flex', 'justify-between')
      expect(head.firstElementChild).toBe(card.getByRole('heading', { level: 3, name: 'shop1' }))
      expect(head.lastElementChild).toBe(buttons)
      expect(databaseCard('shop1').firstElementChild).toBe(head)
    })

    it('shows each user on one line: the roles, the password as text, masked or saying there is none, and the buttons', async () => {
      await open({ appDatabases: [SHOP] })

      expect(columnsOf(usersOf('shop1'))).toEqual(['User', 'Roles', 'Password', 'Actions'])
      expect(sortableColumns(usersOf('shop1'))).toEqual(['User', 'Roles', 'Password'])
      expect(usersOf('shop1').querySelector('tbody :is(input, textarea, select)')).toBeNull()
      expect(cellsOf(userRow('app1'))).toEqual(['app1', '—', MASK, ''])
      expect(buttonsOf(userRow('app1'))).toEqual([
        'Show password of app1',
        'Copy password of app1',
        'Show connection of app1',
        'Edit user app1',
        'Delete user app1'
      ])
      expect(passwordText('app1', section())).toBe(MASK)
      expectOn(within(userRow('app1')).getByRole('button', { name: 'Show password of app1' }))
      expectOn(within(userRow('app1')).getByRole('button', { name: 'Copy password of app1' }))
      expect(cellsOf(userRow('app2'))).toEqual(['app2', '—', 'No password stored', ''])
      expectOff(within(userRow('app2')).getByRole('button', { name: 'Show password of app2' }))
      expectOff(within(userRow('app2')).getByRole('button', { name: 'Copy password of app2' }))
    })

    it('shows the host part of a MySQL user, its roles with a warning for each the catalogue does not know, and its notes', async () => {
      await open({
        engine: 'MYSQL',
        appDatabases: [
          appDatabase(1, [
            appUser(1, {
              hostPattern: '10.0.%',
              roles: ['SELECT', 'my own grant'],
              unknownRoles: ['my own grant'],
              notes: 'The shop.'
            })
          ])
        ]
      })

      expect(columnsOf(usersOf('shop1'))).toEqual(['User', 'Roles', 'Password', 'Host part', 'Notes', 'Actions'])
      expect(cellsOf(userRow('app1'))).toEqual([
        'app1',
        'SELECTmy own grantNot in the catalogue',
        MASK,
        '10.0.%',
        'The shop.',
        ''
      ])
      const row = within(userRow('app1'))
      expect(row.getByRole('list', { name: 'Roles of app1' })).toBeInTheDocument()
      expect(row.getAllByText('Not in the catalogue')).toHaveLength(1)
      expect(row.getByText('The shop.')).toHaveClass('italic')
    })

    it('shows no authentication database for a MongoDB user, which has none', async () => {
      await open({ engine: 'MONGODB', appDatabases: [SHOP] })

      expect(columnsOf(usersOf('shop1'))).toEqual(['User', 'Roles', 'Password', 'Actions'])
    })

    it('sorts the users of one database, and leaves those of another as they came', async () => {
      const users = [appUser(1, { username: 'beta' }), appUser(2, { username: 'alpha' })]
      await open({
        appDatabases: [
          appDatabase(1, users),
          appDatabase(2, [appUser(3, { username: 'delta' }), appUser(4, { username: 'carol' })])
        ]
      })
      const usernames = (database: string) =>
        within(usersOf(database))
          .getAllByRole('rowheader')
          .map((cell) => cell.textContent)

      pressHeader(usersOf('shop1'), 'User')

      expect(usernames('shop1')).toEqual(['alpha', 'beta'])
      expect(usernames('shop2')).toEqual(['delta', 'carol'])
      expect(sortedColumns(usersOf('shop2'))).toEqual([])
    })

    it('says nothing of a password it was never sent', async () => {
      const { container } = await open({ appDatabases: [SHOP] })

      expect(container.textContent).not.toContain(FAKE_PASSWORD)
    })

    it('reveals the password of a user on request, with the secret of that user', async () => {
      const { stub } = await open({ appDatabases: [SHOP] }, { RevealSecret: { data: { revealSecret: FAKE_PASSWORD } } })

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Show password of app1' }))

      await waitFor(() => {
        expect(passwordText('app1', section())).toBe(FAKE_PASSWORD)
      })
      expect(callsOf(stub.calls, 'RevealSecret')[0]).toMatchObject({ variables: { id: 'usec-1' } })
    })

    it('hides the reveal rate limit in the one sentence', async () => {
      await open({ appDatabases: [SHOP] }, { RevealSecret: refusedWithCode('RATE_LIMITED', 'x') })

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Show password of app1' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(REVEAL_RATE_LIMITED)
    })

    it('has a Connection button for each user, which opens the panel of that user', async () => {
      const { stub } = await open({ appDatabases: [SHOP] }, { AppDatabaseUserConnection: userConnectionReply({ id: 'usr-2' }) })
      expect(screen.getAllByRole('button', { name: /^Show connection of/ })).toHaveLength(2)

      fireEvent.click(within(userRow('app2')).getByRole('button', { name: 'Show connection of app2' }))

      expect(await screen.findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
      expect(callsOf(stub.calls, 'AppDatabaseUserConnection')[0]).toMatchObject({ variables: { id: 'usr-2' } })
    })
  })

  describe('adding a database', () => {
    const openAdd = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
      const rendered = await open({ appDatabases: [], ...overrides }, replies)
      fireEvent.click(section().getByRole('button', { name: 'Add database' }))
      expect(screen.getByLabelText('Database name')).toHaveFocus()

      return rendered
    }

    it('opens a form with a name and the hint of the engine, empty', async () => {
      await openAdd()

      expect(screen.getByLabelText('Database name')).toHaveValue('')
      expect(screen.getByText(DATABASE_NAME_HINT.POSTGRES)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save new database' })).toBeInTheDocument()
    })

    it.each(['MONGODB', 'REDIS', 'POSTGRES', 'MYSQL'] as const)('says what a name is for %s', async (engine) => {
      await openAdd({ engine })

      expect(screen.getByText(DATABASE_NAME_HINT[engine])).toBeInTheDocument()
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openAdd()

      expectSaveButton(screen.getByRole('button', { name: 'Save new database' }), 'Save new database')
      expectFormCross(screen.getByRole('button', { name: 'Cancel database form' }), 'Cancel database form')
      press('Cancel database form')

      expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('asks for a name, and sends nothing', async () => {
      const { stub } = await openAdd()

      press('Save new database')

      expect(await screen.findByText(DATABASE_NAME_REQUIRED)).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('holds a Redis name to an index before the service is asked', async () => {
      const { stub } = await openAdd({ engine: 'REDIS' })
      fill('Database name', '16')

      press('Save new database')

      expect(await screen.findByText(REDIS_INDEX_MESSAGE)).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('starts at 0 on a Redis Cluster, says why, and sends it as it is', async () => {
      const { stub } = await openAdd(
        { engine: 'REDIS', topology: 'CLUSTER' },
        { CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } } }
      )
      expect(screen.getByLabelText('Database name')).toHaveValue('0')
      expect(screen.getByText(REDIS_CLUSTER_HINT)).toBeInTheDocument()

      press('Save new database')

      await waitForCalls(stub.calls, 'CreateAppDatabase')
      expect(callsOf(stub.calls, 'CreateAppDatabase')[0]?.variables).toEqual({ input: { idDbInstance: 'ins-1', name: '0' } })
    })

    it('takes no other index on a Redis Cluster, before the service is asked', async () => {
      const { stub } = await openAdd({ engine: 'REDIS', topology: 'CLUSTER' })
      fill('Database name', '1')

      press('Save new database')

      expect(await screen.findByText(REDIS_CLUSTER_MESSAGE)).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('starts empty on a Redis that is not a cluster', async () => {
      await openAdd({ engine: 'REDIS', topology: 'SENTINEL' })

      expect(screen.getByLabelText('Database name')).toHaveValue('')
      expect(screen.getByText(DATABASE_NAME_HINT.REDIS)).toBeInTheDocument()
    })

    it('sends the name trimmed to the instance, then shows the instance as it is now with the form closed', async () => {
      const { stub } = await openAdd({}, { CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } } })
      // The page reads the instance again: the second answer is the first with the new database.
      fill('Database name', '  orders  ')

      press('Save new database')

      await waitForCalls(stub.calls, 'CreateAppDatabase')
      expect(callsOf(stub.calls, 'CreateAppDatabase')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { input: { idDbInstance: 'ins-1', name: 'orders' } }
      })
      await waitForCalls(stub.calls, 'DbInstance', 2)
      await waitFor(() => {
        expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      })
    })

    it('shows the database that was added once the instance is read again', async () => {
      stubGraphQL({
        DbInstance: [
          instanceDetail(1, { appDatabases: [] }),
          instanceDetail(1, { appDatabases: [appDatabase(2, [], { name: 'orders' })] })
        ],
        CreateAppDatabase: { data: { createAppDatabase: { id: 'db-2' } } }
      })
      await renderRoute('/instances/ins-1')
      await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
      fireEvent.click(section().getByRole('button', { name: 'Add database' }))
      fill('Database name', 'orders')

      press('Save new database')

      expect(await section().findByRole('heading', { level: 3, name: 'orders' })).toBeInTheDocument()
    })

    it.each([
      ['a name the engine refuses', 'BAD_USER_INPUT', DATABASE_REFUSED],
      ['a name the instance has', 'CONFLICT', DATABASE_NAME_TAKEN],
      ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
      ['any other refusal', 'INTERNAL', DATABASE_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await openAdd({}, { CreateAppDatabase: refusedWithCode(code, 'a message of the service') })
      fill('Database name', 'orders')

      press('Save new database')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Database name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Database name')).toHaveValue('orders')
    })

    it('says its own sentence when the service cannot be reached, and drops it when the next try works', async () => {
      await openAdd({}, { CreateAppDatabase: [{ networkError: 'offline' }, { data: { createAppDatabase: { id: 'db-9' } } }] })
      fill('Database name', 'orders')

      press('Save new database')
      expect(await screen.findByRole('alert')).toHaveTextContent(DATABASE_SAVE_UNAVAILABLE)
      press('Save new database')

      await waitFor(() => {
        expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('renaming a database', () => {
    const openRename = async (replies: GraphQLReplies = {}, overrides: Record<string, unknown> = {}, name = 'shop1') => {
      const rendered = await open({ appDatabases: [SHOP, appDatabase(2, [])], ...overrides }, replies)
      fireEvent.click(within(databaseCard(name)).getByRole('button', { name: `Rename database ${name}` }))

      return rendered
    }

    it('puts the form in place of the heading of that database only, with its name', async () => {
      await openRename()

      expect(screen.getByLabelText('Database name')).toHaveValue('shop1')
      expect(screen.getAllByLabelText('Database name')).toHaveLength(1)
      expect(screen.queryByRole('heading', { level: 3, name: 'shop1' })).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 3, name: 'shop2' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save database' })).toBeInTheDocument()
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openRename()

      press('Cancel database form')

      expect(screen.getByRole('heading', { level: 3, name: 'shop1' })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('sends the new name, trimmed, for that database', async () => {
      const { stub } = await openRename({ UpdateAppDatabase: { data: { updateAppDatabase: { id: 'db-1' } } } })
      fill('Database name', ' shop-v2 ')

      press('Save database')

      await waitForCalls(stub.calls, 'UpdateAppDatabase')
      expect(callsOf(stub.calls, 'UpdateAppDatabase')[0]?.variables).toEqual({ id: 'db-1', input: { name: 'shop-v2' } })
      await waitForCalls(stub.calls, 'DbInstance', 2)
    })

    it('renames a database of a Redis Cluster to 0 only, showing the index it is saved under', async () => {
      const { stub } = await openRename(
        { UpdateAppDatabase: { data: { updateAppDatabase: { id: 'db-1' } } } },
        { engine: 'REDIS', topology: 'CLUSTER', appDatabases: [appDatabase(1, [], { name: '3' })] },
        '3'
      )
      expect(screen.getByLabelText('Database name')).toHaveValue('3')
      expect(screen.getByText(REDIS_CLUSTER_HINT)).toBeInTheDocument()

      press('Save database')

      expect(await screen.findByText(REDIS_CLUSTER_MESSAGE)).toBeInTheDocument()
      expect(callsOf(stub.calls, 'UpdateAppDatabase')).toHaveLength(0)

      fill('Database name', '0')
      press('Save database')

      await waitForCalls(stub.calls, 'UpdateAppDatabase')
      expect(callsOf(stub.calls, 'UpdateAppDatabase')[0]?.variables).toEqual({ id: 'db-1', input: { name: '0' } })
    })

    it.each([
      ['a name the engine refuses', 'BAD_USER_INPUT', DATABASE_REFUSED],
      ['a name the instance has', 'CONFLICT', DATABASE_NAME_TAKEN],
      ['a database that is gone', 'NOT_FOUND', DATABASE_GONE],
      ['any other refusal', 'INTERNAL', DATABASE_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await openRename({ UpdateAppDatabase: refusedWithCode(code, 'a message of the service') })
      fill('Database name', 'other')

      press('Save database')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Database name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.getByLabelText('Database name')).toHaveValue('other')
    })
  })

  describe('deleting a database', () => {
    const openDelete = (replies: GraphQLReplies = {}, after?: Record<string, unknown>) =>
      open({ appDatabases: [SHOP, appDatabase(2, [])] }, replies, after)

    it('asks first, says what goes with it, and sends nothing when the admin cancels', async () => {
      const { stub } = await openDelete()

      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this database?' })

      expect(dialog).toHaveTextContent(
        'Deleting this database also deletes its users, their stored passwords and their links to subdomains.'
      )
      expectDeleteAnswers(dialog, 'Delete database')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
      expect(stub.calls).toHaveLength(1)
    })

    it('deletes on confirmation and shows the instance as it is now', async () => {
      const { stub } = await openDelete(
        { DeleteAppDatabase: { data: { deleteAppDatabase: true } } },
        { appDatabases: [appDatabase(2, [])] }
      )

      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      await confirm('Delete this database?')

      await waitForCalls(stub.calls, 'DeleteAppDatabase')
      expect(callsOf(stub.calls, 'DeleteAppDatabase')[0]?.variables).toEqual({ id: 'db-1' })
      await waitFor(() => {
        expect(screen.queryByRole('heading', { level: 3, name: 'shop1' })).not.toBeInTheDocument()
      })
      expect(screen.getByRole('heading', { level: 3, name: 'shop2' })).toBeInTheDocument()
    })

    it.each([
      ['a database that is gone', 'NOT_FOUND', DATABASE_GONE],
      ['any other refusal', 'INTERNAL', DATABASE_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, under that database only', async (_label, code, sentence) => {
      await openDelete({ DeleteAppDatabase: refusedWithCode(code, 'a message of the service') })

      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      await confirm('Delete this database?')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.getByRole('heading', { level: 3, name: 'shop1' })).toBeInTheDocument()
    })

    it('drops the sentence when the admin opens an editor', async () => {
      await openDelete({ DeleteAppDatabase: refusedWithCode('INTERNAL', 'x') })
      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      await confirm('Delete this database?')
      await screen.findByRole('alert')

      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Rename database shop1' }))

      await screen.findByLabelText('Database name')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('drops the sentence when a later delete works, though the page still lists the database', async () => {
      const { stub } = await openDelete({
        DeleteAppDatabase: [refusedWithCode('INTERNAL', 'x'), { data: { deleteAppDatabase: true } }]
      })
      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      await confirm('Delete this database?')
      await screen.findByRole('alert')

      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Delete database shop1' }))
      await confirm('Delete this database?')

      await waitForCalls(stub.calls, 'DeleteAppDatabase', 2)
      await waitForCalls(stub.calls, 'DbInstance', 2)
      expect(screen.getByRole('heading', { level: 3, name: 'shop1' })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('adding a user', () => {
    const openAdd = async (overrides: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
      const rendered = await open({ appDatabases: [SHOP, appDatabase(2, [])], ...overrides }, replies)
      fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Add user to shop1' }))
      expect(screen.getByLabelText('Username')).toHaveFocus()

      return rendered
    }

    it('opens a form with a username, roles, a password and notes, under the database it was asked for', async () => {
      await openAdd()

      expect(screen.getByLabelText('Username')).toHaveValue('')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByLabelText('Notes')).toHaveValue('')
      expectPasswordToggle(screen.getByLabelText('Password'), 'user password')
      expect(within(databaseCard('shop1')).getByRole('button', { name: 'Save new user' })).toBeInTheDocument()
      expect(within(databaseCard('shop2')).queryByRole('button', { name: 'Save new user' })).not.toBeInTheDocument()
      expect(within(databaseCard('shop2')).getByRole('button', { name: 'Add user to shop2' })).toBeInTheDocument()
    })

    it('keeps its button where it is while the form is open, and the form as it is when it is pressed again', async () => {
      await openAdd()
      const add = () => within(databaseCard('shop1')).getByRole('button', { name: 'Add user to shop1' })
      expect(databaseCard('shop1').firstElementChild).toContainElement(add())
      fill('Username', 'typed')

      fireEvent.click(add())

      expect(screen.getAllByLabelText('Username')).toHaveLength(1)
      expect(screen.getByLabelText('Username')).toHaveValue('typed')
      expect(databaseCard('shop1').lastElementChild).toBe(screen.getByLabelText('Username').closest('form'))
    })

    it('has no authentication database, not even for MongoDB, and the host part of a MySQL instance only', async () => {
      await openAdd({ engine: 'MONGODB' })
      expect(screen.queryByLabelText('Authentication database')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Host part')).not.toBeInTheDocument()
    })

    it('asks for the host part of a MySQL instance', async () => {
      await openAdd({ engine: 'MYSQL' })

      expect(screen.getByLabelText('Host part')).toHaveValue('')
    })

    it('offers no removal of a password, for a user that does not have one yet', async () => {
      await openAdd()

      expect(screen.getByText('Optional. It is stored encrypted and can be revealed later.')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openAdd()

      expectSaveButton(screen.getByRole('button', { name: 'Save new user' }), 'Save new user')
      expectFormCross(screen.getByRole('button', { name: 'Cancel user form' }), 'Cancel user form')
      press('Cancel user form')

      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('asks for a username, and sends nothing', async () => {
      const { stub } = await openAdd()

      press('Save new user')

      expect(await screen.findByText('Enter the username.')).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('sends the user without a password key and without an authentication database, then shows the instance as it is now', async () => {
      const { stub } = await openAdd(
        { engine: 'MONGODB' },
        { CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-9' } } } }
      )
      fill('Username', ' reports ')

      press('Save new user')

      await waitForCalls(stub.calls, 'CreateAppDatabaseUser')
      const { variables } = callsOf(stub.calls, 'CreateAppDatabaseUser')[0] as GraphQLCall
      expect(variables).toEqual({
        input: { idAppDatabase: 'db-1', username: 'reports', hostPattern: null, notes: null, roles: [] }
      })
      expect(Object.keys(variables.input as Record<string, unknown>)).not.toContain('password')
      expect(Object.keys(variables.input as Record<string, unknown>)).not.toContain('authDatabase')
      await waitForCalls(stub.calls, 'DbInstance', 2)
      await waitFor(() => {
        expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      })
    })

    it('sends the password exactly as typed, the host part of a MySQL user and the roles', async () => {
      const { stub } = await openAdd(
        { engine: 'MYSQL' },
        { CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-9' } } } }
      )
      fill('Username', 'app')
      fill('Host part', ' 10.0.% ')
      fill('Password', `  ${FAKE_PASSWORD}  `)
      fill('Notes', ' for the shop ')
      fireEvent.change(screen.getByLabelText('Add a role from the catalogue'), { target: { value: 'SELECT' } })

      press('Save new user')

      await waitForCalls(stub.calls, 'CreateAppDatabaseUser')
      expect(callsOf(stub.calls, 'CreateAppDatabaseUser')[0]?.variables).toEqual({
        input: {
          idAppDatabase: 'db-1',
          username: 'app',
          hostPattern: '10.0.%',
          notes: 'for the shop',
          roles: ['SELECT'],
          password: `  ${FAKE_PASSWORD}  `
        }
      })
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', USER_REFUSED],
      ['a username the database has', 'CONFLICT', USER_NAME_TAKEN],
      ['a database that is gone', 'NOT_FOUND', DATABASE_GONE],
      ['any other refusal', 'INTERNAL', USER_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, keeps the form, and empties the password', async (_label, code, sentence) => {
      await openAdd({}, { CreateAppDatabaseUser: refusedWithCode(code, 'a message of the service') })
      fill('Username', 'app')
      fill('Password', FAKE_PASSWORD)

      press('Save new user')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Username')).toHaveValue('app')
      expect(screen.getByLabelText('Password')).toHaveValue('')
    })

    it('leaves the editor of the other database behind when one is opened', async () => {
      await openAdd()

      fireEvent.click(within(databaseCard('shop2')).getByRole('button', { name: 'Add user to shop2' }))

      expect(screen.getAllByLabelText('Username')).toHaveLength(1)
      expect(within(databaseCard('shop1')).getByRole('button', { name: 'Add user to shop1' })).toBeInTheDocument()
    })
  })

  describe('editing a user', () => {
    const openEdit = async (replies: GraphQLReplies = {}, overrides: Record<string, unknown> = {}) => {
      const rendered = await open({ appDatabases: [SHOP], ...overrides }, replies)
      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Edit user app1' }))

      return rendered
    }

    it('fills the form with the user, and never with its password', async () => {
      await openEdit({}, { appDatabases: [appDatabase(1, [appUser(1, { notes: 'The shop.' })])] })

      expect(screen.getByLabelText('Username')).toHaveValue('app1')
      expect(screen.getByLabelText('Notes')).toHaveValue('The shop.')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByRole('button', { name: 'Save user' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Show password of app1' })).not.toBeInTheDocument()
    })

    it('keeps the stored password by sending no password key, and sends no authentication database', async () => {
      const { stub } = await openEdit(
        { UpdateAppDatabaseUser: { data: { updateAppDatabaseUser: { id: 'usr-1' } } } },
        { engine: 'MONGODB' }
      )
      fill('Username', 'app-renamed')

      press('Save user')

      await waitForCalls(stub.calls, 'UpdateAppDatabaseUser')
      expect(callsOf(stub.calls, 'UpdateAppDatabaseUser')[0]?.variables).toEqual({
        id: 'usr-1',
        input: { username: 'app-renamed', hostPattern: null, notes: null, roles: [] }
      })
      await waitForCalls(stub.calls, 'DbInstance', 2)
    })

    it('sends a typed password as the new one, and null to remove the stored one', async () => {
      const { stub } = await openEdit({ UpdateAppDatabaseUser: { data: { updateAppDatabaseUser: { id: 'usr-1' } } } })
      fill('Password', FAKE_PASSWORD)
      press('Save user')
      await waitForCalls(stub.calls, 'UpdateAppDatabaseUser')
      expect(callsOf(stub.calls, 'UpdateAppDatabaseUser')[0]?.variables).toMatchObject({ input: { password: FAKE_PASSWORD } })

      fireEvent.click(await screen.findByRole('button', { name: 'Edit user app1' }))
      press('Remove password')
      press('Save user')

      await waitForCalls(stub.calls, 'UpdateAppDatabaseUser', 2)
      expect(callsOf(stub.calls, 'UpdateAppDatabaseUser')[1]?.variables).toMatchObject({ input: { password: null } })
    })

    it('offers no removal for a user without a password', async () => {
      await open({ appDatabases: [SHOP] })
      fireEvent.click(within(userRow('app2')).getByRole('button', { name: 'Edit user app2' }))

      expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openEdit()

      press('Cancel user form')

      expect(screen.getByRole('rowheader', { name: 'app1' })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', USER_REFUSED],
      ['a username the database has', 'CONFLICT', USER_NAME_TAKEN],
      ['a user that is gone', 'NOT_FOUND', USER_GONE],
      ['any other refusal', 'INTERNAL', USER_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form', async (_label, code, sentence) => {
      await openEdit({ UpdateAppDatabaseUser: refusedWithCode(code, 'a message of the service') })

      press('Save user')

      await findErrorToast(sentence)
      expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
      expect(screen.getByLabelText('Username')).toHaveValue('app1')
    })
  })

  describe('deleting a user', () => {
    const openDelete = (replies: GraphQLReplies = {}, after?: Record<string, unknown>) =>
      open({ appDatabases: [SHOP] }, replies, after)

    it('asks first, says the password and the links go with it, and sends nothing when the admin cancels', async () => {
      const { stub } = await openDelete()

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this user?' })

      expect(dialog).toHaveTextContent('The user, its stored password and its links to subdomains will be deleted.')
      expectDeleteAnswers(dialog, 'Delete user')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
      expect(stub.calls).toHaveLength(1)
    })

    it('deletes on confirmation and shows the instance as it is now', async () => {
      const { stub } = await openDelete(
        { DeleteAppDatabaseUser: { data: { deleteAppDatabaseUser: true } } },
        { appDatabases: [appDatabase(1, [appUser(2, { hasPassword: false, secretId: null })])] }
      )

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      await confirm('Delete this user?')

      await waitForCalls(stub.calls, 'DeleteAppDatabaseUser')
      expect(callsOf(stub.calls, 'DeleteAppDatabaseUser')[0]?.variables).toEqual({ id: 'usr-1' })
      await waitFor(() => {
        expect(screen.queryByRole('rowheader', { name: 'app1' })).not.toBeInTheDocument()
      })
      expect(screen.getByRole('rowheader', { name: 'app2' })).toBeInTheDocument()
    })

    it.each([
      ['a user that is gone', 'NOT_FOUND', USER_GONE],
      ['any other refusal', 'INTERNAL', USER_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, under that user only', async (_label, code, sentence) => {
      await openDelete({ DeleteAppDatabaseUser: refusedWithCode(code, 'a message of the service') })

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      await confirm('Delete this user?')

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(sentence)
      expect(screen.getAllByRole('alert')).toHaveLength(1)
      expect(alert.closest('tr')?.previousElementSibling).toBe(userRow('app1'))
    })

    it('drops the sentence when the admin opens the editor of that user', async () => {
      await openDelete({ DeleteAppDatabaseUser: refusedWithCode('INTERNAL', 'x') })
      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      await confirm('Delete this user?')
      await screen.findByRole('alert')

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Edit user app1' }))

      await screen.findByLabelText('Username')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('drops the sentence when a later delete works, though the page still lists the user', async () => {
      const { stub } = await openDelete({
        DeleteAppDatabaseUser: [refusedWithCode('INTERNAL', 'x'), { data: { deleteAppDatabaseUser: true } }]
      })
      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      await confirm('Delete this user?')
      await screen.findByRole('alert')

      fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Delete user app1' }))
      await confirm('Delete this user?')

      await waitForCalls(stub.calls, 'DeleteAppDatabaseUser', 2)
      await waitForCalls(stub.calls, 'DbInstance', 2)
      expect(screen.getByRole('rowheader', { name: 'app1' })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('has one form open at a time, across the databases and the users', async () => {
    await open({ appDatabases: [SHOP, appDatabase(2, [])] })

    fireEvent.click(section().getByRole('button', { name: 'Add database' }))
    expect(screen.getAllByLabelText('Database name')).toHaveLength(1)
    fireEvent.click(within(databaseCard('shop1')).getByRole('button', { name: 'Rename database shop1' }))
    expect(screen.getAllByLabelText('Database name')).toHaveLength(1)
    expect(screen.getByLabelText('Database name')).toHaveValue('shop1')
    fireEvent.click(within(databaseCard('shop2')).getByRole('button', { name: 'Add user to shop2' }))
    expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
    expect(screen.getAllByLabelText('Username')).toHaveLength(1)
    fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Edit user app1' }))
    expect(screen.getAllByLabelText('Username')).toHaveLength(1)
    expect(screen.getByLabelText('Username')).toHaveValue('app1')
  })

  it('uses the engine of a connection panel from the instance page for a MongoDB user', async () => {
    await open({ engine: 'MONGODB', appDatabases: [SHOP] }, { AppDatabaseUserConnection: userConnectionReply({}, MONGODB) })

    fireEvent.click(within(userRow('app1')).getByRole('button', { name: 'Show connection of app1' }))

    expect(await screen.findByRole('region', { name: 'Create script' })).toBeInTheDocument()
  })
})
