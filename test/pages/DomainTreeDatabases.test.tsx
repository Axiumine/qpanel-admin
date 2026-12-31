import { MASK } from '@axiumine/qpanel-common/connection/types'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PASSWORD_COPIED } from '@/accounts/messages'
import { ENDPOINT } from '@/api/endpoints'
import { IconCopy, IconEye, IconLink, IconPen, IconUnlink, IconUserPlus } from '@/components/ui/icons'
import {
  CREATED_NOT_LINKED,
  DATABASE_NAME_TAKEN,
  DATABASE_REFUSED,
  DATABASE_SAVE_UNAVAILABLE,
  DATABASES_LOAD_UNAVAILABLE,
  LINK_GONE,
  LINK_UNAVAILABLE,
  UNLINK_UNAVAILABLE,
  USER_NAME_TAKEN,
  USER_SAVE_UNAVAILABLE
} from '@/databases/messages'
import { DATABASE_NAME_HINT, REDIS_CLUSTER_HINT, REDIS_INDEX_MESSAGE } from '@/databases/schemas'
import { INSTANCE_GONE, INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { stubClipboard } from '../helpers/clipboard'
import { MONGODB, userConnectionReply } from '../helpers/connection'
import { buttonsOf, cellsOf, columnsOf, credentialRow, passwordText } from '../helpers/credentials'
import { domainReply, linkedUser, subdomainRow } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { held, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectIconButton, expectOff, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { FAKE_PASSWORD, instanceDatabases, instanceOptions } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { pressHeader, sortableColumns } from '../helpers/sorting'
import { findErrorToast, findToast, shownToasts } from '../helpers/toasts'

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

/**
 * The page of `dom-1` with these subdomains, the first answer being the first read and the second the read after a change. Every user's
 * connection panel is open from the start, so the service is asked for connections as well.
 */
const open = async (subdomains: readonly unknown[], replies: GraphQLReplies = {}, after?: readonly unknown[]) => {
  const stub = stubGraphQL({
    Domain:
      after === undefined ? domainReply({ subdomains }) : [domainReply({ subdomains }), domainReply({ subdomains: after })],
    AppDatabaseUserConnection: userConnectionReply(),
    ...replies
  })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })

  return { stub, ...rendered }
}

const FQDN = 'label1.müller.de'
const databases = () => within(screen.getByRole('region', { name: `Databases of ${FQDN}` }))

const table = () => databases().getByRole('table', { name: `Database users of ${FQDN}` })
const userRow = (username: string) => credentialRow(username, databases())

const withUsers = (...users: readonly unknown[]) => [subdomainRow(1, [], { databaseUsers: users })]

const PICKERS = {
  DbInstanceOptions: instanceOptions([
    ['Main PostgreSQL', 'POSTGRES'],
    ['Cache', 'REDIS'],
    ['Documents', 'MONGODB'],
    ['Legacy', 'MYSQL']
  ])
}

const SHOP = { id: 'db-1', name: 'shop', users: [['usr-1', 'app'] as const, ['usr-2', 'reports'] as const] }
const POSTGRES = instanceDatabases(1, 'POSTGRES', [SHOP, { id: 'db-2', name: 'empty', users: [] }])

describe('the database users of a subdomain', () => {
  describe('what they show', () => {
    it('says there are none, and offers to link one and to make one', async () => {
      await open([
        subdomainRow(1),
        subdomainRow(2, [], {
          label: 'xn--mnchen-3ya',
          fqdn: 'xn--mnchen-3ya.xn--mller-kva.de',
          unicodeFqdn: 'münchen.müller.de'
        })
      ])

      expect(databases().getByText('No database users.')).toBeInTheDocument()
      expect(databases().queryByRole('table')).not.toBeInTheDocument()
      const link = databases().getByRole('button', { name: `Link existing user to ${FQDN}` })
      expectIconButton(link, 'Link existing user', IconLink)
      const create = databases().getByRole('button', { name: `New database user for ${FQDN}` })
      expectIconButton(create, 'New database user', IconUserPlus)
      expect(screen.getAllByRole('region', { name: /^Databases of / })).toHaveLength(2)
      expect(screen.queryByRole('group')).not.toBeInTheDocument()
    })

    it('asks for the users in the same request as the tree, and then for the connection of each of them', async () => {
      const { stub } = await open(withUsers(linkedUser(1)))

      await waitForCalls(stub.calls, 'AppDatabaseUserConnection')
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Domain', 'AppDatabaseUserConnection'])
      expect(stub.calls[0]).toMatchObject({ variables: { id: 'dom-1' } })
      expect(stub.calls[1]).toMatchObject({ variables: { id: 'usr-1' } })
    })

    it('lists each user on one line, with its database, its instance, which links to the instance, and its engine', async () => {
      await open(
        withUsers(
          linkedUser(1),
          linkedUser(2, {
            databaseName: '3',
            idDbInstance: 'ins-2',
            instanceName: 'Cache',
            engine: 'REDIS',
            username: 'sessions'
          })
        )
      )

      expect(columnsOf(table())).toEqual(['User', 'Roles', 'Password', 'Database', 'Instance', 'Actions'])
      expect(sortableColumns(table())).toEqual(['User', 'Roles', 'Password', 'Database', 'Instance'])
      // The header and the filters, then each user's line with its connection panel under it.
      expect(within(table()).getAllByRole('row')).toHaveLength(6)
      expect(cellsOf(userRow('app1'))).toEqual(['app1', '—', MASK, 'shop', 'Main PostgreSQLPostgreSQL', ''])
      expect(cellsOf(userRow('sessions'))).toEqual(['sessions', '—', MASK, '3', 'CacheRedis', ''])
      // A name longer than its room is cut, and whole in its tooltip.
      expect(within(userRow('app1')).getByText('shop')).toHaveAttribute('title', 'shop')
      const instance = within(userRow('app1')).getByRole('link', { name: 'Main PostgreSQL' })
      // Its tooltip says the engine too, which a narrow cell does not show beside the name.
      expect(instance).toHaveAttribute('title', 'Main PostgreSQL (PostgreSQL)')
      expect(instance).toHaveClass('truncate', 'min-w-0')
      expect(instance.parentElement).toHaveClass('@container')
      expect(within(userRow('app1')).getByText('PostgreSQL').parentElement).toHaveClass('@max-[8.5rem]:sr-only')
      // The instance and the database give way to the user and its roles.
      expect(instance.closest('td')).toHaveClass('w-[23%]', 'max-w-0')
      expect(within(userRow('app1')).getByText('shop').closest('td')).toHaveClass('w-[12%]', 'max-w-0')
      expect(within(userRow('app1')).getByRole('link', { name: 'Main PostgreSQL' })).toHaveAttribute('href', '/instances/ins-1')
      expect(within(userRow('sessions')).getByRole('link', { name: 'Cache' })).toHaveAttribute('href', '/instances/ins-2')
      expect(buttonsOf(userRow('app1'))).toEqual([
        'Show password of app1 of shop',
        'Copy password of app1 of shop',
        'Hide connection of app1 of shop',
        `Edit user app1 of shop on ${FQDN}`,
        `Unlink user app1 of shop from ${FQDN}`
      ])
    })

    it('lists the roles of a user, with a warning for each one the catalogue does not know', async () => {
      await open(withUsers(linkedUser(1, { roles: ['SELECT', 'my own grant'], unknownRoles: ['my own grant'] })))

      const roles = within(userRow('app1')).getByRole('list', { name: 'Roles of app1' })
      expect(
        within(roles)
          .getAllByRole('listitem')
          .map((item) => item.textContent)
      ).toEqual(['SELECT', 'my own grantNot in the catalogue'])
    })

    it.each([
      ['by its name', 'main', ['app1']],
      ['by its engine', 'redis', ['sessions']]
    ])('filters the users by their instance, %s', async (_label, typed, users) => {
      await open(withUsers(linkedUser(1), linkedUser(2, { instanceName: 'Cache', engine: 'REDIS', username: 'sessions' })))

      fill('Filter Instance', typed)

      expect(
        within(table())
          .getAllByRole('rowheader')
          .map((cell) => cell.textContent)
      ).toEqual(users)
    })

    it.each([
      ['User', ['alpha', 'beta', 'gamma']],
      ['Database', ['gamma', 'beta', 'alpha']],
      ['Instance', ['beta', 'gamma', 'alpha']],
      ['Roles', ['alpha', 'gamma', 'beta']],
      // The one with no password first.
      ['Password', ['gamma', 'beta', 'alpha']]
    ])('sorts the users by %s', async (header, order) => {
      await open(
        withUsers(
          linkedUser(1, { username: 'beta', databaseName: 'two', instanceName: 'Alpha', roles: ['write'] }),
          linkedUser(2, { username: 'alpha', databaseName: 'z-last', instanceName: 'Zulu', roles: ['admin'] }),
          linkedUser(3, { username: 'gamma', databaseName: 'one', instanceName: 'Mike', roles: ['read'], secretId: null })
        )
      )

      pressHeader(table(), header)

      expect(
        within(table())
          .getAllByRole('rowheader')
          .map((cell) => cell.textContent)
      ).toEqual(order)
    })

    it('shows the password of each user as text on its line: masked, or saying there is none', async () => {
      await open(withUsers(linkedUser(1), linkedUser(2, { databaseName: 'orders', secretId: null })))

      expect(table().querySelector('tbody :is(input, textarea, select)')).toBeNull()
      expect(passwordText('app1 of shop', databases())).toBe(MASK)
      const stored = within(userRow('app1'))
      expectIconButton(stored.getByRole('button', { name: 'Show password of app1 of shop' }), 'Show password', IconEye, 'bare')
      expectIconButton(stored.getByRole('button', { name: 'Copy password of app1 of shop' }), 'Copy password', IconCopy, 'bare')
      expect(passwordText('app2 of orders', databases())).toBe('No password stored')
      const none = within(userRow('app2'))
      expectOff(none.getByRole('button', { name: 'Show password of app2 of orders' }))
      expectOff(none.getByRole('button', { name: 'Copy password of app2 of orders' }))
    })

    it('copies the password of a user with the secret the tree names for it, without showing it', async () => {
      const clipboard = stubClipboard()
      const { stub } = await open(withUsers(linkedUser(1), linkedUser(2)), {
        RevealSecret: { data: { revealSecret: FAKE_PASSWORD } }
      })

      fireEvent.click(databases().getByRole('button', { name: 'Copy password of app2 of shop' }))

      await findToast(PASSWORD_COPIED)
      expect(clipboard.written).toEqual([FAKE_PASSWORD])
      expect(callsOf(stub.calls, 'RevealSecret').map((call) => call.variables)).toStrictEqual([{ id: 'sec-2' }])
      expect(passwordText('app2 of shop', databases())).toBe(MASK)
    })

    it('shows the connection panel of every user from the start, under its line, masked', async () => {
      const { stub } = await open(withUsers(linkedUser(1), linkedUser(2, { databaseName: 'orders' })))

      for (const [username, name] of [
        ['app1', 'app1 of shop'],
        ['app2', 'app2 of orders']
      ] as const) {
        const button = screen.getByRole('button', { name: `Hide connection of ${name}` })
        expect(button).toHaveAttribute('aria-expanded', 'true')
        const panel = screen.getByRole('region', { name: `Connection of ${name}` })
        expect(panel.closest('tr')?.previousElementSibling).toBe(userRow(username))
        expect(await within(panel).findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
        expect(panel.textContent).toContain('********')
      }
      expect(callsOf(stub.calls, 'AppDatabaseUserConnection').map((call) => call.variables)).toStrictEqual([
        { id: 'usr-1' },
        { id: 'usr-2' }
      ])
    })

    it('closes the panel of one user, and opens it again, asking the service for that user by id', async () => {
      const { stub } = await open(withUsers(linkedUser(1), linkedUser(2)), {
        AppDatabaseUserConnection: userConnectionReply({ id: 'usr-2', username: 'app2' }, MONGODB)
      })
      await waitForCalls(stub.calls, 'AppDatabaseUserConnection', 2)

      fireEvent.click(screen.getByRole('button', { name: 'Hide connection of app2 of shop' }))

      expect(screen.queryByRole('region', { name: 'Connection of app2 of shop' })).not.toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Connection of app1 of shop' })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Show connection of app2 of shop' }))

      const panel = screen.getByRole('region', { name: 'Connection of app2 of shop' })
      expect(await within(panel).findByRole('region', { name: 'Create script' })).toBeInTheDocument()
      await waitForCalls(stub.calls, 'AppDatabaseUserConnection', 3)
      expect(callsOf(stub.calls, 'AppDatabaseUserConnection')[2]).toMatchObject({ variables: { id: 'usr-2' } })
    })

    it('lists the users of each subdomain under that subdomain only', async () => {
      await open([
        subdomainRow(1, [], { databaseUsers: [linkedUser(1)] }),
        subdomainRow(2, [], { label: 'api', fqdn: 'api.xn--mller-kva.de', unicodeFqdn: 'api.müller.de', databaseUsers: [] })
      ])

      expect(databases().getByText('app1')).toBeInTheDocument()
      expect(
        within(screen.getByRole('region', { name: 'Databases of api.müller.de' })).getByText('No database users.')
      ).toBeInTheDocument()
    })
  })

  describe('editing', () => {
    const openEdit = async (replies: GraphQLReplies = {}, after?: readonly unknown[]) => {
      const rendered = await open(withUsers(linkedUser(1), linkedUser(2)), { InstanceDatabases: POSTGRES, ...replies }, after)
      const button = screen.getByRole('button', { name: `Edit user app1 of shop on ${FQDN}` })
      expectIconButton(button, 'Edit user', IconPen)
      fireEvent.click(button)
      await screen.findByLabelText('Database name')

      return rendered
    }
    const form = () => screen.queryByRole('group', { name: 'Edit app1 of shop' })

    it('gives the line to the form of that user, filled, with the password under the username and empty', async () => {
      await openEdit()

      expect(screen.getByLabelText('Username')).toHaveValue('app1')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByLabelText('Database name')).toHaveValue('shop')
      expect(
        screen.getByLabelText('Username').compareDocumentPosition(screen.getByLabelText('Password')) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        screen.getByLabelText('Password').compareDocumentPosition(screen.getByRole('group', { name: 'Roles' })) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expectSaveButton(screen.getByRole('button', { name: 'Save user' }), 'Save user')
      expectSaveButton(screen.getByRole('button', { name: 'Save database' }), 'Save database')
      expect(screen.queryByRole('button', { name: `Edit user app1 of shop on ${FQDN}` })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: `Edit user app2 of shop on ${FQDN}` })).toBeInTheDocument()
    })

    it('saves the user, closes the form and reads the domain again', async () => {
      const { stub } = await openEdit(
        { UpdateAppDatabaseUser: { data: { updateAppDatabaseUser: { id: 'usr-1' } } } },
        withUsers(linkedUser(1, { username: 'writer' }), linkedUser(2))
      )

      fill('Username', 'writer')
      press('Save user')

      await waitForCalls(stub.calls, 'Domain', 2)
      expect(callsOf(stub.calls, 'UpdateAppDatabaseUser')[0]).toMatchObject({
        variables: { id: 'usr-1', input: { username: 'writer', roles: [] } }
      })
      expect(form()).not.toBeInTheDocument()
      expect(await databases().findByText('writer')).toBeInTheDocument()
    })

    it('renames the database, closes the form and reads the domain again', async () => {
      const { stub } = await openEdit({ UpdateAppDatabase: { data: { updateAppDatabase: { id: 'db-1' } } } })

      fill('Database name', 'store')
      press('Save database')

      await waitForCalls(stub.calls, 'Domain', 2)
      expect(callsOf(stub.calls, 'UpdateAppDatabase')[0]).toMatchObject({
        variables: { id: 'db-1', input: { name: 'store' } }
      })
      expect(form()).not.toBeInTheDocument()
    })

    it('keeps the form and says why, when the user or the database name is refused', async () => {
      await openEdit({
        UpdateAppDatabaseUser: refusedWithCode('CONFLICT', 'x'),
        UpdateAppDatabase: refusedWithCode('CONFLICT', 'x')
      })

      press('Save user')
      await findErrorToast(USER_NAME_TAKEN)
      press('Save database')
      await findErrorToast(DATABASE_NAME_TAKEN)

      expect(form()).toBeInTheDocument()
    })

    it('says that the databases could not be read, and still edits the user', async () => {
      await open(withUsers(linkedUser(1)), { InstanceDatabases: refusedWithCode('INTERNAL', 'x') })

      fireEvent.click(screen.getByRole('button', { name: `Edit user app1 of shop on ${FQDN}` }))

      await findErrorToast(DATABASES_LOAD_UNAVAILABLE)
      expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save user' })).toBeInTheDocument()
    })

    it('leaves the form by its cross', async () => {
      await openEdit()

      press('Cancel user form')

      expect(form()).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: `Edit user app1 of shop on ${FQDN}` })).toBeInTheDocument()
    })
  })

  describe('unlinking', () => {
    const openUnlink = (replies: GraphQLReplies = {}, after?: readonly unknown[]) =>
      open(withUsers(linkedUser(1), linkedUser(2)), replies, after)
    const unlinkButton = (username: string) =>
      screen.getByRole('button', { name: `Unlink user ${username} of shop from ${FQDN}` })

    it('sends the subdomain and the user, then shows the subdomain as it is now', async () => {
      const { stub } = await openUnlink(
        { UnlinkSubdomainDatabaseUser: { data: { unlinkSubdomainDatabaseUser: true } } },
        withUsers(linkedUser(2))
      )

      fireEvent.click(unlinkButton('app1'))

      await waitForCalls(stub.calls, 'UnlinkSubdomainDatabaseUser')
      expect(callsOf(stub.calls, 'UnlinkSubdomainDatabaseUser')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { idSubdomain: 'sub-1', idAppDatabaseUser: 'usr-1' }
      })
      await waitFor(() => {
        expect(screen.queryByText('app1')).not.toBeInTheDocument()
      })
      expect(screen.getByText('app2')).toBeInTheDocument()
    })

    it('is an icon on the row of each user, named after the user, its database and the subdomain', async () => {
      await openUnlink()

      expectIconButton(unlinkButton('app1'), 'Unlink user', IconUnlink)
      expectIconButton(unlinkButton('app2'), 'Unlink user', IconUnlink)
    })

    it('asks nothing of the admin first: unlinking deletes neither the user nor its password', async () => {
      await openUnlink({ UnlinkSubdomainDatabaseUser: { data: { unlinkSubdomainDatabaseUser: true } } })

      fireEvent.click(unlinkButton('app1'))

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })

    it('shows the subdomain as it is now when the link was already gone', async () => {
      const { stub } = await openUnlink({ UnlinkSubdomainDatabaseUser: { data: { unlinkSubdomainDatabaseUser: false } } })

      fireEvent.click(unlinkButton('app1'))

      await waitForCalls(stub.calls, 'Domain', 2)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it.each([
      ['an id the service cannot read', 'NOT_FOUND', LINK_GONE],
      ['any other refusal', 'INTERNAL', UNLINK_UNAVAILABLE]
    ])('says its own sentence for %s', async (_label, code, sentence) => {
      await openUnlink({ UnlinkSubdomainDatabaseUser: refusedWithCode(code, 'a message of the service') })

      fireEvent.click(unlinkButton('app1'))

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    })

    it('drops the sentence when the admin opens a form', async () => {
      await openUnlink({ UnlinkSubdomainDatabaseUser: refusedWithCode('INTERNAL', 'x') }, undefined)
      fireEvent.click(unlinkButton('app1'))
      expect(await screen.findByText(UNLINK_UNAVAILABLE)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))

      expect(screen.queryByText(UNLINK_UNAVAILABLE)).not.toBeInTheDocument()
    })

    it('drops the sentence when a later unlink works, though the page still lists the user', async () => {
      const { stub } = await openUnlink({
        UnlinkSubdomainDatabaseUser: [refusedWithCode('INTERNAL', 'x'), { data: { unlinkSubdomainDatabaseUser: true } }]
      })
      fireEvent.click(unlinkButton('app1'))
      await screen.findByRole('alert')

      fireEvent.click(unlinkButton('app1'))

      await waitForCalls(stub.calls, 'UnlinkSubdomainDatabaseUser', 2)
      await waitForCalls(stub.calls, 'Domain', 2)
      expect(screen.getByText('app1')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('linking an existing user', () => {
    const openLink = async (replies: GraphQLReplies = {}, after?: readonly unknown[]) => {
      const rendered = await open(withUsers(linkedUser(9)), { ...PICKERS, ...replies }, after)
      fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))

      return rendered
    }
    const group = () => screen.getByRole('group', { name: 'Link a database user' })

    it('opens a form with the instances to choose from, and nothing about their users yet', async () => {
      const { stub } = await openLink()

      expect(await within(group()).findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })).toBeInTheDocument()
      expect(
        Array.from((screen.getByLabelText('Instance') as HTMLSelectElement).options).map((option) => option.textContent)
      ).toEqual(['Choose an instance', 'Main PostgreSQL (PostgreSQL)', 'Cache (Redis)', 'Documents (MongoDB)', 'Legacy (MySQL)'])
      expect(screen.getByLabelText('Instance')).toHaveValue('')
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
      expect(screen.queryByText('Loading the databases…')).not.toBeInTheDocument()
      expectSaveOff(screen.getByRole('button', { name: 'Save linked user' }))
      expect(callsOf(stub.calls, 'InstanceDatabases')).toHaveLength(0)
    })

    it('asks the service for the instances again each time it is opened', async () => {
      const { stub } = await openLink()
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      press('Cancel linking a user')

      fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      await waitForCalls(stub.calls, 'DbInstanceOptions', 2)
    })

    it('says only the first instances are listed when there are more', async () => {
      await openLink({ DbInstanceOptions: instanceOptions([['Main PostgreSQL', 'POSTGRES']], 150) })

      expect(await screen.findByText('Only the first 1 of 150 are listed.')).toBeInTheDocument()
    })

    it('says its own sentence when the instances cannot be listed, and offers no choice', async () => {
      await openLink({ DbInstanceOptions: refusedWithCode('INTERNAL', 'a message of the service') })

      expect(await screen.findByRole('alert')).toHaveTextContent(INSTANCES_LOAD_UNAVAILABLE)
      expect(screen.queryByLabelText('Instance')).not.toBeInTheDocument()
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    })

    it('asks for the databases of the instance that is chosen, and lists their users under their database', async () => {
      const { stub } = await openLink({ InstanceDatabases: POSTGRES })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      choose('Instance', 'ins-1')

      const user = await screen.findByLabelText('User')
      expect(callsOf(stub.calls, 'InstanceDatabases')[0]).toMatchObject({ variables: { id: 'ins-1' } })
      expect(
        within(user)
          .getAllByRole('group')
          .map((optgroup) => optgroup.getAttribute('label'))
      ).toEqual(['shop'])
      expect(Array.from((user as HTMLSelectElement).options).map((option) => option.textContent)).toEqual([
        'Choose a user',
        'app',
        'reports'
      ])
      expect(user).toHaveValue('')
      expectSaveOff(screen.getByRole('button', { name: 'Save linked user' }))
    })

    it('says it is loading until the databases are there', async () => {
      await openLink({ InstanceDatabases: { pending: true } })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      choose('Instance', 'ins-1')

      expect(await screen.findByRole('status')).toHaveTextContent('Loading the databases…')
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
    })

    it('says its own sentence when the databases cannot be read', async () => {
      await openLink({ InstanceDatabases: refusedWithCode('INTERNAL', 'a message of the service') })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      choose('Instance', 'ins-1')

      expect(await screen.findByRole('alert')).toHaveTextContent(DATABASES_LOAD_UNAVAILABLE)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
    })

    it('says an instance has no database users yet, also when it has databases without any', async () => {
      await openLink({ InstanceDatabases: instanceDatabases(1, 'POSTGRES', [{ id: 'db-2', name: 'empty', users: [] }]) })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      choose('Instance', 'ins-1')

      expect(await screen.findByText('This instance has no database users yet.')).toBeInTheDocument()
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
    })

    it('leaves out the databases that have no users, and keeps the ones that have', async () => {
      await openLink({ InstanceDatabases: POSTGRES })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })

      choose('Instance', 'ins-1')

      const user = await screen.findByLabelText('User')
      expect(within(user).queryByRole('group', { name: 'empty' })).not.toBeInTheDocument()
      expect(within(user).getByRole('group', { name: 'shop' })).toBeInTheDocument()
    })

    it('drops the user and the databases of the first instance when another is chosen, and shows nothing of the first while the second is on its way', async () => {
      await openLink({
        InstanceDatabases: [POSTGRES, { pending: true }]
      })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-2')
      expectSaveOn(screen.getByRole('button', { name: 'Save linked user' }))

      choose('Instance', 'ins-2')

      expect(await screen.findByRole('status')).toHaveTextContent('Loading the databases…')
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
      expectSaveOff(screen.getByRole('button', { name: 'Save linked user' }))
    })

    it('forgets the chosen user when the instance is chosen again', async () => {
      await openLink({ InstanceDatabases: POSTGRES })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-2')

      choose('Instance', '')
      expect(screen.queryByLabelText('User')).not.toBeInTheDocument()
      choose('Instance', 'ins-1')

      expect(await screen.findByLabelText('User')).toHaveValue('')
      expectSaveOff(screen.getByRole('button', { name: 'Save linked user' }))
    })

    it('closes on Cancel, and sends nothing', async () => {
      const { stub } = await openLink()

      const save = screen.getByRole('button', { name: 'Save linked user' })
      expectSaveButton(save, 'Save linked user')
      // No form element stands around it: pressing it is what saves.
      expect(save).toHaveAttribute('type', 'button')
      expectFormCross(screen.getByRole('button', { name: 'Cancel linking a user' }), 'Cancel linking a user')
      press('Cancel linking a user')

      expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'LinkSubdomainDatabaseUser')).toHaveLength(0)
    })

    it('links the chosen user to the subdomain, then shows the subdomain as it is now with the form closed', async () => {
      const { stub } = await openLink(
        { InstanceDatabases: POSTGRES, LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true } } },
        withUsers(linkedUser(9), linkedUser(2))
      )
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-2')

      press('Save linked user')

      await waitForCalls(stub.calls, 'LinkSubdomainDatabaseUser')
      expect(callsOf(stub.calls, 'LinkSubdomainDatabaseUser')[0]).toMatchObject({
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { idSubdomain: 'sub-1', idAppDatabaseUser: 'usr-2' }
      })
      expect(await databases().findByText('app2')).toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      await openLink({
        InstanceDatabases: POSTGRES,
        LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true }, gate }
      })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-1')

      press('Save linked user')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save linked user' }))
      })
      release()
      await waitFor(() => {
        expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
      })
    })

    it.each([
      ['a subdomain or a user that is gone', 'NOT_FOUND', LINK_GONE],
      ['any other refusal', 'INTERNAL', LINK_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the form with its choice', async (_label, code, sentence) => {
      await openLink({
        InstanceDatabases: POSTGRES,
        LinkSubdomainDatabaseUser: refusedWithCode(code, 'a message of the service')
      })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-1')

      press('Save linked user')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.getByLabelText('User')).toHaveValue('usr-1')
      expectSaveOn(screen.getByRole('button', { name: 'Save linked user' }))
    })

    it('drops the sentence when the next try works', async () => {
      await openLink({
        InstanceDatabases: POSTGRES,
        LinkSubdomainDatabaseUser: [{ networkError: 'offline' }, { data: { linkSubdomainDatabaseUser: true } }]
      })
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      choose('Instance', 'ins-1')
      await screen.findByLabelText('User')
      choose('User', 'usr-1')

      press('Save linked user')
      expect(await screen.findByRole('alert')).toHaveTextContent(LINK_UNAVAILABLE)
      press('Save linked user')

      await waitFor(() => {
        expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('making a database and a user in place', () => {
    const openCreate = async (replies: GraphQLReplies = {}, after?: readonly unknown[]) => {
      const rendered = await open(withUsers(linkedUser(9)), { ...PICKERS, ...replies }, after)
      fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      expect(screen.getByLabelText('Instance')).toHaveFocus()

      return rendered
    }
    const group = () => screen.getByRole('group', { name: 'New database user' })
    const chooseInstance = async (id: string) => {
      choose('Instance', id)
      await screen.findByLabelText('Database')
    }

    it('opens a form with the instances to choose from, and a way out', async () => {
      await openCreate()

      expect(screen.getByLabelText('Instance')).toHaveValue('')
      expect(screen.queryByLabelText('Database')).not.toBeInTheDocument()
      expect(screen.queryByText('Loading the databases…')).not.toBeInTheDocument()
      expectFormCross(within(group()).getByRole('button', { name: 'Cancel new database user' }), 'Cancel new database user')
    })

    it('offers the databases of the instance and a new one, and asks for nothing more until one is chosen', async () => {
      await openCreate({ InstanceDatabases: POSTGRES })

      await chooseInstance('ins-1')

      expect(
        Array.from((screen.getByLabelText('Database') as HTMLSelectElement).options).map((option) => option.textContent)
      ).toEqual(['Choose a database', 'shop', 'empty', 'New database'])
      expect(screen.getByLabelText('Database')).toHaveValue('')
      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      expect(within(group()).getByRole('button', { name: 'Cancel new database user' })).toBeInTheDocument()
    })

    it('says it is loading, and says why when the databases cannot be read', async () => {
      await openCreate({ InstanceDatabases: [{ pending: true }] })
      choose('Instance', 'ins-1')
      expect(await screen.findByRole('status')).toHaveTextContent('Loading the databases…')
    })

    it('says its own sentence when the databases cannot be read', async () => {
      await openCreate({ InstanceDatabases: refusedWithCode('INTERNAL', 'a message of the service') })

      choose('Instance', 'ins-1')

      expect(await screen.findByRole('alert')).toHaveTextContent(DATABASES_LOAD_UNAVAILABLE)
      expect(screen.queryByLabelText('Database')).not.toBeInTheDocument()
    })

    it.each([
      ['an instance alone', null],
      ['a database that exists', 'db-1'],
      ['a new database', 'new']
    ])('has one cross, at the head of the whole form, with %s chosen', async (_label, database) => {
      await openCreate({ InstanceDatabases: POSTGRES })
      await chooseInstance('ins-1')

      if (database !== null) choose('Database', database)

      expect(within(group()).getAllByRole('button', { name: /^Cancel/ })).toHaveLength(1)
      expectFormCross(within(group()).getByRole('button', { name: 'Cancel new database user' }), 'Cancel new database user')
    })

    it('closes on Cancel, wherever the admin is, and sends nothing', async () => {
      const { stub } = await openCreate({ InstanceDatabases: POSTGRES })
      press('Cancel new database user')
      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      await chooseInstance('ins-1')
      choose('Database', 'db-1')
      press('Cancel new database user')
      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
      await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
      await chooseInstance('ins-1')
      choose('Database', 'new')
      press('Cancel new database user')
      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
      expect(callsOf(stub.calls, 'CreateAppDatabase')).toHaveLength(0)
      expect(callsOf(stub.calls, 'CreateAppDatabaseUser')).toHaveLength(0)
    })

    describe('in a database that exists', () => {
      const openUser = async (replies: GraphQLReplies = {}, instance = POSTGRES, id = 'ins-1', after?: readonly unknown[]) => {
        const rendered = await openCreate({ InstanceDatabases: instance, ...replies }, after)
        await chooseInstance(id)
        choose('Database', 'db-1')

        return rendered
      }

      it('asks for a username, an authentication database, roles, a password and notes of a MongoDB user', async () => {
        await openUser({}, instanceDatabases(3, 'MONGODB', [SHOP]), 'ins-3')

        expect(screen.getByLabelText('Username')).toHaveValue('')
        expect(screen.getByLabelText('Password')).toHaveValue('')
        expect(screen.getByLabelText('Notes')).toHaveValue('')
        expect(screen.getByLabelText('Authentication database')).toHaveValue('')
        expect(screen.queryByLabelText('Host part')).not.toBeInTheDocument()
        expectSaveButton(screen.getByRole('button', { name: 'Save new user' }), 'Save new user')
        expect(screen.queryByRole('button', { name: 'Cancel user form' })).not.toBeInTheDocument()
        expect(within(group()).getAllByRole('button', { name: /^Cancel/ })).toHaveLength(1)
      })

      it('asks for the host part of a MySQL instance', async () => {
        await openUser({}, instanceDatabases(4, 'MYSQL', [SHOP]), 'ins-4')

        expect(screen.getByLabelText('Host part')).toHaveValue('')
      })

      it('offers no removal of a password, for a user that does not have one yet', async () => {
        await openUser()

        expect(screen.getByText('Optional. It is stored encrypted and can be revealed later.')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
      })

      it('offers the catalogue of the engine of the instance that was chosen', async () => {
        await openUser({}, instanceDatabases(4, 'MYSQL', [SHOP]), 'ins-4')

        const options = within(screen.getByLabelText('Add a role from the catalogue'))
          .getAllByRole('option')
          .map((option) => option.textContent)
        expect(options).toContain('SELECT')
        expect(options).not.toContain('readWrite')
      })

      it('asks for a username, and sends nothing', async () => {
        const { stub } = await openUser()

        press('Save new user')

        expect(await screen.findByText('Enter the username.')).toBeInTheDocument()
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')).toHaveLength(0)
      })

      it('makes the user in that database, links it to the subdomain, and shows the subdomain as it is now', async () => {
        const { stub } = await openUser(
          {
            CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-7' } } },
            LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true } }
          },
          POSTGRES,
          'ins-1',
          withUsers(linkedUser(9), linkedUser(7, { username: 'fresh' }))
        )
        fill('Username', ' fresh ')
        fill('Password', FAKE_PASSWORD)

        press('Save new user')

        await waitForCalls(stub.calls, 'LinkSubdomainDatabaseUser')
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')[0]).toMatchObject({
          url: ENDPOINT.adminResource,
          authorization: 'Bearer access:tok-1',
          variables: {
            input: {
              idAppDatabase: 'db-1',
              username: 'fresh',
              authDatabase: null,
              hostPattern: null,
              notes: null,
              roles: [],
              password: FAKE_PASSWORD
            }
          }
        })
        expect(callsOf(stub.calls, 'LinkSubdomainDatabaseUser')[0]?.variables).toEqual({
          idSubdomain: 'sub-1',
          idAppDatabaseUser: 'usr-7'
        })
        expect(callsOf(stub.calls, 'CreateAppDatabase')).toHaveLength(0)
        expect(await databases().findByText('fresh')).toBeInTheDocument()
        expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
        expect(shownToasts()).toStrictEqual([])
      })

      it('sends the host part of a MySQL user', async () => {
        const { stub } = await openUser(
          {
            CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-7' } } },
            LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true } }
          },
          instanceDatabases(4, 'MYSQL', [SHOP]),
          'ins-4'
        )
        fill('Username', 'fresh')
        fill('Host part', ' 10.0.% ')

        press('Save new user')

        await waitForCalls(stub.calls, 'CreateAppDatabaseUser')
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')[0]?.variables).toMatchObject({ input: { hostPattern: '10.0.%' } })
      })

      it.each([
        [
          'a field the service refused',
          'BAD_USER_INPUT',
          'The user was not saved: a value was refused. Check the fields and save again.'
        ],
        ['a username the database has', 'CONFLICT', USER_NAME_TAKEN],
        ['a database that is gone', 'NOT_FOUND', 'This database no longer exists. Reload the page.'],
        ['any other refusal', 'INTERNAL', USER_SAVE_UNAVAILABLE]
      ])(
        'says its own sentence for %s, keeps the form, empties the password and links nothing',
        async (_label, code, sentence) => {
          const { stub } = await openUser({ CreateAppDatabaseUser: refusedWithCode(code, 'a message of the service') })
          fill('Username', 'fresh')
          fill('Password', FAKE_PASSWORD)

          press('Save new user')

          await findErrorToast(sentence)
          expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
          expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
          expect(screen.getByLabelText('Username')).toHaveValue('fresh')
          expect(screen.getByLabelText('Password')).toHaveValue('')
          expect(callsOf(stub.calls, 'LinkSubdomainDatabaseUser')).toHaveLength(0)
        }
      )

      it('closes the form and says where the user is when it was made but could not be linked, and makes it no second time', async () => {
        const { stub } = await openUser(
          {
            CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-7' } } },
            LinkSubdomainDatabaseUser: refusedWithCode('INTERNAL', 'a message of the service')
          },
          POSTGRES,
          'ins-1',
          withUsers(linkedUser(9))
        )
        fill('Username', 'fresh')

        press('Save new user')

        await findToast(CREATED_NOT_LINKED, 'error')
        expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
        expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')).toHaveLength(1)
        await waitForCalls(stub.calls, 'Domain', 2)
        expect(shownToasts()).toStrictEqual([[CREATED_NOT_LINKED, 'error']])
      })
    })

    describe('in a new database', () => {
      const openName = async (replies: GraphQLReplies = {}, instance = POSTGRES, id = 'ins-1') => {
        const rendered = await openCreate({ InstanceDatabases: instance, ...replies })
        await chooseInstance(id)
        choose('Database', 'new')

        return rendered
      }

      it('asks for the name first, with the hint of the engine, and no user yet', async () => {
        await openName()

        expect(screen.getByLabelText('Database name')).toHaveValue('')
        expect(screen.getByText(DATABASE_NAME_HINT.POSTGRES)).toBeInTheDocument()
        expectSaveButton(screen.getByRole('button', { name: 'Save new database' }), 'Save new database')
        expect(screen.queryByRole('button', { name: 'Cancel database form' })).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
        expect(within(group()).getAllByRole('button', { name: /^Cancel/ })).toHaveLength(1)
      })

      it('starts at 0 on a Redis Cluster, says why, and makes that database', async () => {
        const { stub } = await openName(
          { CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } } },
          instanceDatabases(2, 'REDIS', [], 'CLUSTER'),
          'ins-2'
        )
        expect(screen.getByLabelText('Database name')).toHaveValue('0')
        expect(screen.getByText(REDIS_CLUSTER_HINT)).toBeInTheDocument()

        press('Save new database')

        await waitForCalls(stub.calls, 'CreateAppDatabase')
        expect(callsOf(stub.calls, 'CreateAppDatabase')[0]?.variables).toEqual({ input: { idDbInstance: 'ins-2', name: '0' } })
      })

      it.each([
        ['MONGODB', 'ins-3'],
        ['REDIS', 'ins-2']
      ] as const)('holds the name to the rule of the engine, %s, before the service is asked', async (engine, id) => {
        const { stub } = await openName({}, instanceDatabases(Number(id.slice(-1)), engine, []), id)
        fill('Database name', engine === 'REDIS' ? '16' : 'my.shop')

        press('Save new database')

        expect(
          await screen.findByText(
            engine === 'REDIS' ? REDIS_INDEX_MESSAGE : 'Do not use spaces or any of / \\ . " $ * < > : | ?'
          )
        ).toBeInTheDocument()
        expect(callsOf(stub.calls, 'CreateAppDatabase')).toHaveLength(0)
      })

      it('makes the database on the chosen instance, chooses it, and asks for the user', async () => {
        const { stub } = await openName({
          CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } },
          InstanceDatabases: [
            POSTGRES,
            instanceDatabases(1, 'POSTGRES', [
              SHOP,
              { id: 'db-2', name: 'empty', users: [] },
              { id: 'db-9', name: 'orders', users: [] }
            ])
          ]
        })
        fill('Database name', '  orders  ')

        press('Save new database')

        await waitForCalls(stub.calls, 'CreateAppDatabase')
        expect(callsOf(stub.calls, 'CreateAppDatabase')[0]).toMatchObject({
          url: ENDPOINT.adminResource,
          authorization: 'Bearer access:tok-1',
          variables: { input: { idDbInstance: 'ins-1', name: 'orders' } }
        })
        expect(await screen.findByLabelText('Username')).toBeInTheDocument()
        await waitForCalls(stub.calls, 'InstanceDatabases', 2)
        expect(screen.getByLabelText('Database')).toHaveValue('db-9')
        expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
        await waitFor(() => {
          expect(within(screen.getByLabelText('Database')).getByRole('option', { name: 'orders' })).toBeInTheDocument()
        })
      })

      it('says the databases cannot be read, and offers only a way out, when the read after the new database fails', async () => {
        await openName({
          CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } },
          InstanceDatabases: [POSTGRES, refusedWithCode('INTERNAL', 'a message of the service')]
        })
        fill('Database name', 'orders')

        press('Save new database')

        expect(await screen.findByRole('alert')).toHaveTextContent(DATABASES_LOAD_UNAVAILABLE)
        expect(screen.queryByLabelText('Database')).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
        expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
        expect(within(group()).getAllByRole('button', { name: /^Cancel/ })).toHaveLength(1)
      })

      it('makes the user in the database it just made, and links it', async () => {
        const { stub } = await openName({
          CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } },
          CreateAppDatabaseUser: { data: { createAppDatabaseUser: { id: 'usr-7' } } },
          LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true } }
        })
        fill('Database name', 'orders')
        press('Save new database')
        await screen.findByLabelText('Username')
        fill('Username', 'fresh')

        press('Save new user')

        await waitForCalls(stub.calls, 'LinkSubdomainDatabaseUser')
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')[0]?.variables).toMatchObject({
          input: { idAppDatabase: 'db-9', username: 'fresh' }
        })
        expect(callsOf(stub.calls, 'LinkSubdomainDatabaseUser')[0]?.variables).toEqual({
          idSubdomain: 'sub-1',
          idAppDatabaseUser: 'usr-7'
        })
      })

      it('keeps the database there and chosen when the user is refused, so that it is not made twice', async () => {
        const { stub } = await openName({
          CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } } },
          CreateAppDatabaseUser: [refusedWithCode('BAD_USER_INPUT', 'x'), { data: { createAppDatabaseUser: { id: 'usr-7' } } }],
          LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true } }
        })
        fill('Database name', 'orders')
        press('Save new database')
        await screen.findByLabelText('Username')
        fill('Username', 'fresh')

        press('Save new user')
        expect(await screen.findByRole('alert')).toHaveTextContent(
          'The user was not saved: a value was refused. Check the fields and save again.'
        )
        press('Save new user')

        await waitForCalls(stub.calls, 'LinkSubdomainDatabaseUser')
        expect(callsOf(stub.calls, 'CreateAppDatabase')).toHaveLength(1)
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')).toHaveLength(2)
        expect(callsOf(stub.calls, 'CreateAppDatabaseUser')[1]?.variables).toMatchObject({ input: { idAppDatabase: 'db-9' } })
      })

      it.each([
        ['a name the engine refuses', 'BAD_USER_INPUT', DATABASE_REFUSED],
        ['a name the instance has', 'CONFLICT', DATABASE_NAME_TAKEN],
        ['an instance that is gone', 'NOT_FOUND', INSTANCE_GONE],
        ['any other refusal', 'INTERNAL', DATABASE_SAVE_UNAVAILABLE]
      ])('says its own sentence for %s, and keeps the name', async (_label, code, sentence) => {
        await openName({ CreateAppDatabase: refusedWithCode(code, 'a message of the service') })
        fill('Database name', 'orders')

        press('Save new database')

        await findErrorToast(sentence)
        expect(screen.getByLabelText('Database name')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
        expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
        expect(screen.getByLabelText('Database name')).toHaveValue('orders')
        expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
      })

      it('starts again from an empty name when the instance is chosen again', async () => {
        await openName({ InstanceDatabases: [POSTGRES, instanceDatabases(1, 'POSTGRES', [])] })
        fill('Database name', 'half')

        choose('Instance', '')
        choose('Instance', 'ins-1')
        await screen.findByLabelText('Database')

        expect(screen.getByLabelText('Database')).toHaveValue('')
        expect(screen.queryByLabelText('Database name')).not.toBeInTheDocument()
      })
    })
  })

  it('has one of the two forms open at a time', async () => {
    await open(withUsers(linkedUser(9)), PICKERS)

    fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))
    expect(screen.getAllByRole('group', { name: /^(Link a database user|New database user)$/ })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))

    expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'New database user' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))
    expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Link a database user' })).toBeInTheDocument()
  })

  it('names the engine of the MongoDB instance in the form of a new database', async () => {
    await open(withUsers(linkedUser(9)), { ...PICKERS, InstanceDatabases: instanceDatabases(3, 'MONGODB', []) })
    fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
    await screen.findByRole('option', { name: 'Documents (MongoDB)' })

    choose('Instance', 'ins-3')
    await screen.findByLabelText('Database')
    choose('Database', 'new')

    expect(screen.getByText(DATABASE_NAME_HINT.MONGODB)).toBeInTheDocument()
  })
})

describe('a form opened while a link is being made', () => {
  it('stays when the link ends', async () => {
    const saving = held()
    const { stub } = await open(withUsers(linkedUser(9)), {
      ...PICKERS,
      InstanceDatabases: POSTGRES,
      LinkSubdomainDatabaseUser: { data: { linkSubdomainDatabaseUser: true }, gate: saving.gate }
    })
    fireEvent.click(screen.getByRole('button', { name: `Link existing user to ${FQDN}` }))
    await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
    choose('Instance', 'ins-1')
    await screen.findByLabelText('User')
    choose('User', 'usr-2')
    press('Save linked user')
    await waitForCalls(stub.calls, 'LinkSubdomainDatabaseUser')
    fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))

    saving.release()

    await waitForCalls(stub.calls, 'Domain', 2)
    expect(screen.getByRole('group', { name: 'New database user' })).toBeInTheDocument()
  })
})

/** Long enough for a released answer to be handled, and for a request that it starts to be sent. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)))

const instancesRead = (calls: Parameters<typeof callsOf>[0]) => callsOf(calls, 'InstanceDatabases').map((call) => call.variables)

describe('a database saved after another instance was chosen', () => {
  const MONGO = instanceDatabases(3, 'MONGODB', [SHOP])

  const saveThenChooseAnother = async () => {
    const saving = held()
    const { stub } = await open(withUsers(linkedUser(9)), {
      ...PICKERS,
      InstanceDatabases: [POSTGRES, MONGO, POSTGRES],
      CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } }, gate: saving.gate }
    })
    fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
    await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
    choose('Instance', 'ins-1')
    await screen.findByLabelText('Database')
    choose('Database', 'new')
    fill('Database name', 'ledger')
    press('Save new database')
    await waitForCalls(stub.calls, 'CreateAppDatabase')
    choose('Instance', 'ins-3')
    await screen.findByLabelText('Database')
    return { stub, saving }
  }

  it('is not chosen for the instance that is there now, which is not read again', async () => {
    const { stub, saving } = await saveThenChooseAnother()

    saving.release()
    await settle()

    expect(instancesRead(stub.calls)).toEqual([{ id: 'ins-1' }, { id: 'ins-3' }])
    expect(screen.getByLabelText('Database')).toHaveValue('')
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('is read from the service when its own instance is chosen again', async () => {
    const { stub, saving } = await saveThenChooseAnother()
    saving.release()
    await settle()

    choose('Instance', 'ins-1')

    await waitForCalls(stub.calls, 'InstanceDatabases', 3)
    expect(instancesRead(stub.calls).at(-1)).toEqual({ id: 'ins-1' })
  })

  it('leaves the new database that is being named for the other instance', async () => {
    const { saving } = await saveThenChooseAnother()
    choose('Database', 'new')

    saving.release()
    await settle()

    expect(screen.getByLabelText('Instance')).toHaveValue('ins-3')
    expect(screen.getByLabelText('Database')).toHaveValue('new')
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })
})

describe('a database saved after another database was chosen', () => {
  it('does not take the place of the chosen one', async () => {
    const saving = held()
    const { stub } = await open(withUsers(linkedUser(9)), {
      ...PICKERS,
      InstanceDatabases: POSTGRES,
      CreateAppDatabase: { data: { createAppDatabase: { id: 'db-9' } }, gate: saving.gate }
    })
    fireEvent.click(screen.getByRole('button', { name: `New database user for ${FQDN}` }))
    await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
    choose('Instance', 'ins-1')
    await screen.findByLabelText('Database')
    choose('Database', 'new')
    fill('Database name', 'ledger')
    press('Save new database')
    await waitForCalls(stub.calls, 'CreateAppDatabase')
    choose('Database', 'db-2')

    saving.release()
    await waitForCalls(stub.calls, 'InstanceDatabases', 2)
    await settle()

    expect(screen.getByLabelText('Database')).toHaveValue('db-2')
  })
})
