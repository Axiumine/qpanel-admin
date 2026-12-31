import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconLink, IconPlus, IconTrash, IconUserPlus } from '@/components/ui/icons'
import { DATABASE_NAME_TAKEN, DATABASE_REFUSED, DATABASES_LOAD_UNAVAILABLE, USER_NAME_TAKEN } from '@/databases/messages'
import { DATABASE_NAME_HINT, DATABASE_NAME_REQUIRED, REDIS_CLUSTER_HINT } from '@/databases/schemas'
import {
  ADDRESS_DRAFT_TWICE,
  DATABASE_DRAFT_TWICE,
  DOMAIN_GONE,
  LINKED_DRAFT_TWICE,
  SERVICE_DRAFT_TWICE,
  SUBDOMAIN_CONTENTS_REFUSED,
  SUBDOMAIN_CONTENTS_TAKEN,
  SUBDOMAIN_SAVE_UNAVAILABLE,
  USERNAME_DRAFT_TWICE
} from '@/domains/messages'
import { SERVER_OPTIONS_UNAVAILABLE } from '@/servers/messages'

import { domainReply, subdomainRow } from '../helpers/domains'
import { fill, press, tick } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectFormCross, expectIconButton, expectSaveButton, expectSaveOff, expectSaveOn } from '../helpers/icons'
import { FAKE_PASSWORD, instanceDatabases, instanceOptions } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { serverOptions } from '../helpers/servers'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const NOTICE = 'Save or cancel the open form before you save the subdomain.'
const CREATED = { data: { createSubdomain: { id: 'sub-9' } } }

const SHOP = { id: 'db-1', name: 'shop', users: [['usr-1', 'app'] as const, ['usr-2', 'reports'] as const] }
const BLOG = { id: 'db-2', name: 'blog', users: [['usr-3', 'writer'] as const] }
const MAIN = instanceDatabases(1, 'POSTGRES', [SHOP, BLOG], 'STANDALONE', 'Main PostgreSQL')
const CACHE = instanceDatabases(2, 'REDIS', [], 'CLUSTER', 'Cache')

const REPLIES: GraphQLReplies = {
  ServerOptions: serverOptions(),
  DbInstanceOptions: instanceOptions([
    ['Main PostgreSQL', 'POSTGRES'],
    ['Cache', 'REDIS']
  ])
}

/** The page of `dom-1` with the form of a new subdomain open. A second `Domain` answer is what the page reads after a save. */
const open = async (replies: GraphQLReplies = {}, after: readonly unknown[] = []) => {
  const stub = stubGraphQL({
    Domain: [domainReply({ subdomains: [] }), domainReply({ subdomains: after })],
    ...REPLIES,
    ...replies
  })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })
  press('Add subdomain')

  return { stub, ...rendered }
}

const form = () => within(screen.getByRole('group', { name: 'New subdomain' }))
const servicesPart = () => within(form().getByRole('region', { name: 'Services to create' }))
const usersPart = () => within(form().getByRole('region', { name: 'Database users to add' }))
const entriesOf = (part: ReturnType<typeof usersPart>) => part.queryAllByRole('listitem').map((item) => item.textContent)
const createButton = () => form().getByRole('button', { name: 'Save new subdomain' })

const sent = (calls: readonly GraphQLCall[]) => callsOf(calls, 'CreateSubdomain')

/** Opens the form of a service, fills the name, and adds it. */
const addService = async (name: string) => {
  press('Add a service')
  expect(screen.getByLabelText('Name')).toHaveFocus()
  fill('Name', name)
  press('Save this service')
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Save this service' })).not.toBeInTheDocument()
  })
}

/** Chooses an instance once the pickers have it. */
const chooseInstance = async (id: string) => {
  await screen.findByRole('option', { name: 'Cache (Redis)' })
  choose('Instance', id)
}

/** Opens the link form, picks a user of the first instance and links it. */
const linkUser = async (idUser: string) => {
  press('Link an existing user')
  await chooseInstance('ins-1')
  await screen.findByLabelText('User')
  choose('User', idUser)
  press('Save linked user')
}

/** Opens the form of a new database user on the first instance, with this database chosen. */
const openNewUser = async (database: string, instance = 'ins-1') => {
  press('Add a new database user')
  expect(screen.getByLabelText('Instance')).toHaveFocus()
  await chooseInstance(instance)
  await screen.findByLabelText('Database')
  choose('Database', database)
}

const addUser = async (username: string) => {
  fill('Username', username)
  press('Save this user')
  await waitFor(() => {
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })
}

describe('the form of a new subdomain', () => {
  describe('what it shows', () => {
    it('shows its fields, an empty list of services and of database users, and the buttons that add to them', async () => {
      await open()

      expect(form().getByLabelText('Label')).toHaveValue('')
      expect(form().getByLabelText('Environment')).toHaveValue('')
      expect(form().getByLabelText('Notes')).toHaveValue('')
      expect(servicesPart().getByRole('heading', { level: 4, name: 'Services to create' })).toBeInTheDocument()
      expect(servicesPart().getByText('No services.')).toBeInTheDocument()
      expect(usersPart().getByRole('heading', { level: 4, name: 'Database users to add' })).toBeInTheDocument()
      expect(usersPart().getByText('No database users.')).toBeInTheDocument()
      expect(form().queryByRole('list')).not.toBeInTheDocument()
      expectIconButton(servicesPart().getByRole('button', { name: 'Add a service' }), 'Add a service', IconPlus)
      expectIconButton(usersPart().getByRole('button', { name: 'Link an existing user' }), 'Link an existing user', IconLink)
      expectIconButton(
        usersPart().getByRole('button', { name: 'Add a new database user' }),
        'Add a new database user',
        IconUserPlus
      )
      expectSaveButton(createButton(), 'Save new subdomain')
      expectFormCross(form().getByRole('button', { name: 'Cancel subdomain form' }), 'Cancel subdomain form')
      // The button stands outside the element of the fields, and submits it all the same.
      expect(createButton()).toHaveAttribute('type', 'submit')
      expect(createButton()).toHaveAttribute('form', form().getByLabelText('Label').closest('form')?.id)
      expectSaveOn(createButton())
      expect(form().queryByText(NOTICE)).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('sends nothing, and closes, on Cancel', async () => {
      const { stub } = await open()
      await addService('web')

      press('Cancel subdomain form')

      expect(screen.queryByRole('group', { name: 'New subdomain' })).not.toBeInTheDocument()
      expect(sent(stub.calls)).toHaveLength(0)
    })
  })

  describe('while a form inside it is open', () => {
    it.each([
      ['a service', 'Add a service', 'Cancel service form'],
      ['an existing user', 'Link an existing user', 'Cancel linking a user'],
      ['a new user', 'Add a new database user', 'Cancel new database user']
    ])('cannot be saved while %s is being filled in, and can again once it is cancelled', async (_label, add, cancel) => {
      const { stub } = await open()
      fill('Label', 'staging')

      press(add)

      expect(form().getByText(NOTICE)).toBeInTheDocument()
      expectSaveOff(createButton())
      fireEvent.click(createButton())
      press(cancel)

      expect(screen.queryByRole('button', { name: cancel })).not.toBeInTheDocument()
      expect(form().queryByText(NOTICE)).not.toBeInTheDocument()
      expectSaveOn(createButton())
      expect(sent(stub.calls)).toHaveLength(0)
    })

    it('has one such form at a time: opening another drops the first', async () => {
      await open()

      press('Add a service')
      press('Link an existing user')
      expect(screen.queryByRole('button', { name: 'Save this service' })).not.toBeInTheDocument()
      expect(screen.getByRole('group', { name: 'Link a database user' })).toBeInTheDocument()

      press('Add a new database user')
      expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
      expect(screen.getByRole('group', { name: 'New database user' })).toBeInTheDocument()

      press('Add a service')
      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Save this service' })).toBeInTheDocument()
    })
  })

  describe('its services', () => {
    it('lists a service with all that was typed: its server by name, its address, its billing and its note', async () => {
      await open()
      press('Add a service')
      await screen.findByRole('option', { name: 'web-2 (Falkenstein)' })

      fill('Name', 'api')
      choose('Server', 'srv-2')
      fill('IP or localhost', '10.0.0.5')
      fill('Port', '8080')
      tick('Billed on its own')
      fill('Price (EUR)', '5.5')
      fireEvent.change(servicesPart().getByLabelText('Notes'), { target: { value: 'Behind the proxy.' } })
      press('Save this service')

      await waitFor(() => {
        expect(servicesPart().queryByRole('button', { name: 'Save this service' })).not.toBeInTheDocument()
      })
      const [api] = servicesPart().getAllByRole('listitem')
      const item = within(api as HTMLElement)
      expect(item.getByText('api')).toBeInTheDocument()
      expect(item.getByText('Server web-2 (Falkenstein)')).toBeInTheDocument()
      expect(item.getByText('10.0.0.5:8080')).toBeInTheDocument()
      expect(item.getByText('€5.50 annual, due in 30 days')).toBeInTheDocument()
      expect(item.getByText('Behind the proxy.')).toHaveClass('italic')
      expectIconButton(item.getByRole('button', { name: 'Remove service api from the new subdomain' }), 'Remove', IconTrash)
      expect(servicesPart().queryByText('No services.')).not.toBeInTheDocument()
      expect(form().queryByText(NOTICE)).not.toBeInTheDocument()
    })

    it('lists a service with its version, its address as a link and its repository as the text it is', async () => {
      await open()
      press('Add a service')

      fill('Name', 'api')
      fill('URL', 'https://api.example.test')
      fill('Version', '2.4.1')
      fill('Repository', 'git@git.example.test:agency/api.git')
      press('Save this service')

      await waitFor(() => {
        expect(servicesPart().queryByRole('button', { name: 'Save this service' })).not.toBeInTheDocument()
      })
      const [api] = servicesPart().getAllByRole('listitem')
      const item = within(api as HTMLElement)
      expect(item.getByText('Version 2.4.1')).toBeInTheDocument()
      const link = item.getByRole('link', { name: 'https://api.example.test' })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link).toHaveClass('break-all')
      const repository = item.getByText('git@git.example.test:agency/api.git')
      expect(repository.closest('a')).toBeNull()
      expect(repository).toHaveClass('break-all')
    })

    it('gives a listed service a line only for what it has: a name alone is one line', async () => {
      await open()

      await addService('worker')

      const name = await servicesPart().findByText('worker')
      expect(name.parentElement?.children).toHaveLength(1)
    })

    it('says in the form of a service that there is no server yet, and where one is added', async () => {
      await open({ ServerOptions: serverOptions([]) })
      press('Add a service')

      expect(await screen.findByRole('link', { name: "Add one on a datacenter's page." })).toHaveAttribute(
        'href',
        '/datacenters'
      )
      expect(servicesPart().queryByLabelText('Server')).not.toBeInTheDocument()
      expect(servicesPart().getByLabelText('IP or localhost')).toBeVisible()
    })

    it('lists a service with no server when the servers cannot be listed', async () => {
      await open({ ServerOptions: refusedWithCode('INTERNAL', 'x') })
      press('Add a service')
      expect(await screen.findByRole('alert')).toHaveTextContent(SERVER_OPTIONS_UNAVAILABLE)

      fill('Name', 'worker')
      press('Save this service')

      await waitFor(() => {
        expect(entriesOf(servicesPart())).toEqual(['worker'])
      })
    })

    it('refuses a second service with a name already listed, and keeps the form', async () => {
      await open()
      await addService('web')

      press('Add a service')
      fill('Name', 'web')
      press('Save this service')

      expect(await screen.findByRole('alert')).toHaveTextContent(SERVICE_DRAFT_TWICE)
      expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(SERVICE_DRAFT_TWICE)
      expect(screen.getByLabelText('Name')).toHaveValue('web')
      expect(entriesOf(servicesPart())).toEqual(['web'])
      fill('Name', 'api')
      press('Save this service')
      await waitFor(() => {
        expect(entriesOf(servicesPart())).toEqual(['web', 'api'])
      })
    })

    it('refuses a second service on the host and port of one listed, on the same server, and says so on the port', async () => {
      await open()
      const fillAt = async (name: string, server: string) => {
        press('Add a service')
        await screen.findByRole('option', { name: 'web-2 (Falkenstein)' })
        fill('Name', name)
        choose('Server', server)
        fill('IP or localhost', 'localhost')
        fill('Port', '80')
        press('Save this service')
      }
      await fillAt('web', 'srv-2')
      await waitFor(() => {
        expect(entriesOf(servicesPart())).toHaveLength(1)
      })

      await fillAt('api', 'srv-2')

      expect(await screen.findByRole('alert')).toHaveTextContent(ADDRESS_DRAFT_TWICE)
      expect(screen.getByLabelText('Port')).toHaveAccessibleDescription(ADDRESS_DRAFT_TWICE)
      expect(entriesOf(servicesPart())).toHaveLength(1)
      fill('Port', '81')
      press('Save this service')
      await waitFor(() => {
        expect(entriesOf(servicesPart())).toHaveLength(2)
      })
    })

    it('takes out the service whose button is pressed, and no other', async () => {
      await open()
      await addService('web')
      await addService('api')

      press('Remove service web from the new subdomain')

      expect(entriesOf(servicesPart())).toEqual(['api'])
      press('Remove service api from the new subdomain')
      expect(servicesPart().getByText('No services.')).toBeInTheDocument()
    })
  })

  describe('its existing database users', () => {
    it('lists a linked user with its database and instance', async () => {
      await open({ InstanceDatabases: MAIN })

      await linkUser('usr-3')

      await waitFor(() => {
        expect(entriesOf(usersPart())).toEqual(['writer of blog on Main PostgreSQLExisting user'])
      })
      expect(usersPart().queryByText('No database users.')).not.toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Link a database user' })).not.toBeInTheDocument()
      expectIconButton(
        usersPart().getByRole('button', { name: 'Remove writer of blog on Main PostgreSQL from the new subdomain' }),
        'Remove',
        IconTrash
      )
    })

    it('lists a user once: linking it again is refused and the form stays', async () => {
      await open({ InstanceDatabases: MAIN })
      await linkUser('usr-1')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toHaveLength(1)
      })

      await linkUser('usr-1')

      expect(await screen.findByRole('alert')).toHaveTextContent(LINKED_DRAFT_TWICE)
      expect(screen.getByRole('group', { name: 'Link a database user' })).toBeInTheDocument()
      expect(entriesOf(usersPart())).toHaveLength(1)
      choose('User', 'usr-2')
      press('Save linked user')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toEqual([
          'app of shop on Main PostgreSQLExisting user',
          'reports of shop on Main PostgreSQLExisting user'
        ])
      })
    })

    it('cannot link before a user is chosen, nor after the choice is taken back or the instance changes', async () => {
      await open({ InstanceDatabases: [MAIN, instanceDatabases(2, 'POSTGRES', [BLOG], 'STANDALONE', 'Second')] })
      press('Link an existing user')
      await chooseInstance('ins-1')
      await screen.findByLabelText('User')
      const link = () => screen.getByRole('button', { name: 'Save linked user' })
      expectSaveOff(link())

      choose('User', 'usr-1')
      expectSaveOn(link())
      choose('User', '')
      expectSaveOff(link())
      choose('User', 'usr-2')
      choose('Instance', 'ins-2')

      await screen.findByRole('option', { name: 'writer' })
      expectSaveOff(link())
    })

    it('takes out the user whose button is pressed, and no other', async () => {
      await open({ InstanceDatabases: MAIN })
      await linkUser('usr-1')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toHaveLength(1)
      })
      await linkUser('usr-2')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toHaveLength(2)
      })

      press('Remove app of shop on Main PostgreSQL from the new subdomain')

      expect(entriesOf(usersPart())).toEqual(['reports of shop on Main PostgreSQLExisting user'])
    })
  })

  describe('its new database users', () => {
    it('asks for the instance, then the database, then the user, and can be cancelled at each step', async () => {
      await open({ InstanceDatabases: MAIN })

      press('Add a new database user')
      const group = within(screen.getByRole('group', { name: 'New database user' }))
      expect(group.queryByLabelText('Database')).not.toBeInTheDocument()
      expect(group.queryByRole('status')).not.toBeInTheDocument()
      expect(group.queryByRole('alert')).not.toBeInTheDocument()
      const crosses = () => group.getAllByRole('button', { name: /^Cancel/ })
      expect(crosses()).toHaveLength(1)
      expectFormCross(group.getByRole('button', { name: 'Cancel new database user' }), 'Cancel new database user')
      await chooseInstance('ins-1')
      await screen.findByLabelText('Database')
      expect(group.getByLabelText('Database')).toHaveValue('')
      expect(group.queryByLabelText('Username')).not.toBeInTheDocument()
      expect(group.queryByLabelText('Database name')).not.toBeInTheDocument()
      expectFormCross(group.getByRole('button', { name: 'Cancel new database user' }), 'Cancel new database user')
      choose('Database', 'db-1')
      expect(group.getByLabelText('Username')).toHaveValue('')
      expect(group.queryByLabelText('Database name')).not.toBeInTheDocument()
      // The form of the user has no cross of its own: the one at the head of the whole group leaves it.
      expect(crosses()).toHaveLength(1)
      expectFormCross(group.getByRole('button', { name: 'Cancel new database user' }), 'Cancel new database user')
      expectSaveButton(group.getByRole('button', { name: 'Save this user' }), 'Save this user')

      press('Cancel new database user')

      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
    })

    it('says the databases could not be read, and can be cancelled', async () => {
      await open({ InstanceDatabases: refusedWithCode('INTERNAL', 'x') })
      press('Add a new database user')
      await chooseInstance('ins-1')

      expect(await screen.findByRole('alert')).toHaveTextContent(DATABASES_LOAD_UNAVAILABLE)
      press('Cancel new database user')

      expect(screen.queryByRole('group', { name: 'New database user' })).not.toBeInTheDocument()
    })

    it('forgets the database and the user typed when another instance is chosen', async () => {
      await open({ InstanceDatabases: [MAIN, CACHE] })
      await openNewUser('db-1')
      fill('Username', 'typed')

      choose('Instance', 'ins-2')

      await screen.findByRole('option', { name: 'New database' })
      await waitFor(() => {
        expect(screen.getByLabelText('Database')).toHaveValue('')
      })
      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    })

    it('starts the user form empty again for another database', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('db-1')
      fill('Username', 'typed')

      choose('Database', 'db-2')

      expect(screen.getByLabelText('Username')).toHaveValue('')
    })

    it('lists a new user of a database that exists, and shows its password nowhere', async () => {
      const { container } = await open({ InstanceDatabases: MAIN })
      await openNewUser('db-2')
      fill('Password', FAKE_PASSWORD)

      await addUser('editor')

      expect(entriesOf(usersPart())).toEqual(['editor of blog on Main PostgreSQLNew userNo roles.'])
      expect(container.innerHTML).not.toContain(FAKE_PASSWORD)
      expect(form().queryByText(NOTICE)).not.toBeInTheDocument()
    })

    it('has no password to remove in the form of a user that is not made yet', async () => {
      await open({ InstanceDatabases: MAIN })

      await openNewUser('db-2')

      expect(screen.getByLabelText('Password')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    })

    it('lists the linked users and the new ones together', async () => {
      await open({ InstanceDatabases: MAIN })
      await linkUser('usr-3')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toHaveLength(1)
      })
      await openNewUser('db-2')

      await addUser('editor')

      expect(entriesOf(usersPart())).toEqual([
        'writer of blog on Main PostgreSQLExisting user',
        'editor of blog on Main PostgreSQLNew userNo roles.'
      ])
      expect(usersPart().queryByText('No database users.')).not.toBeInTheDocument()
    })

    it('says the roles each new user will be given', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('db-2')
      for (const role of ['SELECT', 'my own grant']) {
        fill('Add another role', role)
        press('Add role')
      }

      await addUser('editor')

      expect(within(usersPart().getByRole('listitem')).getByText('Roles: SELECT, my own grant')).toBeInTheDocument()
    })

    it('names a new database with its user, on the rule of the engine, and starts empty each time', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('new')

      expect(screen.getByLabelText('Database name')).toHaveValue('')
      expect(screen.getByLabelText('Database name')).toHaveAccessibleDescription(DATABASE_NAME_HINT.POSTGRES)
      fill('Database name', 'old')
      choose('Database', 'db-1')
      choose('Database', 'new')

      expect(screen.getByLabelText('Database name')).toHaveValue('')
      fill('Database name', '  catalog  ')
      await addUser('owner')

      expect(entriesOf(usersPart())).toEqual(['owner of catalog on Main PostgreSQLNew user and databaseNo roles.'])
    })

    it('starts the name of a new database of a Redis Cluster on 0', async () => {
      await open({ InstanceDatabases: CACHE })

      await openNewUser('new', 'ins-2')

      expect(screen.getByLabelText('Database name')).toHaveValue('0')
      expect(screen.getByLabelText('Database name')).toHaveAccessibleDescription(REDIS_CLUSTER_HINT)
    })

    it('says what is wrong with the name of a new database beside it, until it is typed again or another database chosen', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('new')
      fill('Username', 'owner')

      press('Save this user')

      expect(await screen.findByText(DATABASE_NAME_REQUIRED)).toBeInTheDocument()
      expect(screen.getByLabelText('Database name')).toBeInvalid()
      expect(screen.getByText(DATABASE_REFUSED)).toBeInTheDocument()
      expect(entriesOf(usersPart())).toEqual([])

      fill('Database name', ' ')
      expect(screen.queryByText(DATABASE_NAME_REQUIRED)).not.toBeInTheDocument()
      expect(screen.getByLabelText('Database name')).toBeValid()

      press('Save this user')
      expect(await screen.findByText(DATABASE_NAME_REQUIRED)).toBeInTheDocument()
      choose('Database', 'db-1')
      choose('Database', 'new')
      expect(screen.queryByText(DATABASE_NAME_REQUIRED)).not.toBeInTheDocument()
    })

    it('refuses a new database under the name of one the instance has, or of one another new user makes', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('new')
      fill('Database name', 'catalog')
      await addUser('owner')

      await openNewUser('new')
      fill('Database name', 'catalog')
      fill('Username', 'second')
      press('Save this user')

      expect(await screen.findByText(DATABASE_DRAFT_TWICE)).toBeInTheDocument()
      expect(screen.getByLabelText('Database name')).toHaveAccessibleDescription(DATABASE_DRAFT_TWICE)
      expect(screen.getByText(DATABASE_REFUSED)).toBeInTheDocument()
      expect(entriesOf(usersPart())).toHaveLength(1)

      fill('Database name', ' shop ')
      fill('Username', 'second')
      press('Save this user')
      expect(await screen.findByText(DATABASE_NAME_TAKEN)).toBeInTheDocument()
      expect(screen.getByLabelText('Database name')).toHaveAccessibleDescription(DATABASE_NAME_TAKEN)
      expect(entriesOf(usersPart())).toHaveLength(1)

      fill('Database name', 'archive')
      await addUser('second')
      expect(entriesOf(usersPart())).toHaveLength(2)
    })

    it('refuses a username the database has, or that another new user of it has, and says so on the field', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('db-1')
      await addUser('editor')

      await openNewUser('db-1')
      fill('Username', ' app ')
      press('Save this user')

      expect(await screen.findByRole('alert')).toHaveTextContent(USER_NAME_TAKEN)
      expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(USER_NAME_TAKEN)
      fill('Username', 'editor')
      press('Save this user')
      await waitFor(() => {
        expect(screen.getByLabelText('Username')).toHaveAccessibleDescription(USERNAME_DRAFT_TWICE)
      })
      expect(entriesOf(usersPart())).toHaveLength(1)

      await addUser('writer')
      await openNewUser('db-2')
      await addUser('editor')
      expect(entriesOf(usersPart())).toHaveLength(3)
    })

    it('takes out the user whose button is pressed, and no other', async () => {
      await open({ InstanceDatabases: MAIN })
      await openNewUser('db-1')
      await addUser('editor')
      await openNewUser('db-2')
      await addUser('viewer')

      press('Remove editor of shop on Main PostgreSQL from the new subdomain')

      expect(entriesOf(usersPart())).toEqual(['viewer of blog on Main PostgreSQLNew userNo roles.'])
    })
  })

  describe('saving it', () => {
    it('sends the subdomain with its services and database users in one request, then reads the domain again', async () => {
      const after = [subdomainRow(9)]
      const { stub } = await open({ InstanceDatabases: MAIN, CreateSubdomain: CREATED }, after)
      fill('Label', 'staging')
      choose('Environment', 'STAGING')
      fill('Notes', 'All at once.')
      press('Add a service')
      await screen.findByRole('option', { name: 'web-1 (Falkenstein)' })
      fill('Name', 'web')
      choose('Server', 'srv-1')
      fill('IP or localhost', 'localhost')
      fill('Port', '80')
      press('Save this service')
      await waitFor(() => {
        expect(entriesOf(servicesPart())).toHaveLength(1)
      })
      await addService('worker')
      await linkUser('usr-1')
      await waitFor(() => {
        expect(entriesOf(usersPart())).toHaveLength(1)
      })
      await openNewUser('db-2')
      fill('Password', FAKE_PASSWORD)
      fireEvent.change(usersPart().getByLabelText('Notes'), { target: { value: 'A note of the user.' } })
      await addUser('editor')
      await openNewUser('new')
      fill('Database name', 'catalog')
      await addUser('owner')
      expect(entriesOf(usersPart())).toEqual([
        'app of shop on Main PostgreSQLExisting user',
        'editor of blog on Main PostgreSQLNew userNo roles.',
        'owner of catalog on Main PostgreSQLNew user and databaseNo roles.'
      ])

      fireEvent.click(createButton())

      await waitFor(() => {
        expect(screen.queryByRole('group', { name: 'New subdomain' })).not.toBeInTheDocument()
      })
      expect(await screen.findByRole('heading', { level: 3, name: 'label9.müller.de' })).toBeInTheDocument()
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
      expect(sent(stub.calls)).toHaveLength(1)
      expect(sent(stub.calls)[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
      const billing = { priceCents: null, invoiceFrequency: null, paymentTermsDays: null }
      expect(sent(stub.calls)[0]?.variables).toStrictEqual({
        input: {
          idDomain: 'dom-1',
          label: 'staging',
          environment: 'STAGING',
          notes: 'All at once.',
          services: [
            {
              name: 'web',
              idServer: 'srv-1',
              host: 'localhost',
              port: 80,
              url: null,
              version: null,
              repositoryUrl: null,
              notes: null,
              ...billing
            },
            {
              name: 'worker',
              idServer: null,
              host: null,
              port: null,
              url: null,
              version: null,
              repositoryUrl: null,
              notes: null,
              ...billing
            }
          ],
          idAppDatabaseUsers: ['usr-1'],
          newDatabaseUsers: [
            {
              idAppDatabase: 'db-2',
              username: 'editor',
              authDatabase: null,
              hostPattern: null,
              roles: [],
              password: FAKE_PASSWORD,
              notes: 'A note of the user.'
            },
            {
              newDatabase: { idDbInstance: 'ins-1', name: 'catalog' },
              username: 'owner',
              authDatabase: null,
              hostPattern: null,
              roles: [],
              notes: null
            }
          ]
        }
      })
    })

    it('takes @ for the domain itself', async () => {
      const apex = subdomainRow(9, [], { label: '@', fqdn: 'xn--mller-kva.de', unicodeFqdn: 'müller.de' })
      const { stub } = await open({ CreateSubdomain: CREATED }, [apex])

      fill('Label', '@')
      fireEvent.click(createButton())

      expect(await screen.findByRole('heading', { level: 3, name: 'müller.de' })).toBeInTheDocument()
      expect(sent(stub.calls)[0]?.variables).toMatchObject({ input: { label: '@' } })
    })

    it('is switched off while the save is on its way, and sends it once', async () => {
      const { stub } = await open({ CreateSubdomain: { pending: true } })
      fill('Label', 'staging')

      fireEvent.click(createButton())

      await waitFor(() => {
        expectSaveOff(createButton())
      })
      fireEvent.click(createButton())
      expect(sent(stub.calls)).toHaveLength(1)
    })

    it.each([
      ['a field the service refused', 'BAD_USER_INPUT', SUBDOMAIN_CONTENTS_REFUSED],
      ['something that is taken', 'CONFLICT', SUBDOMAIN_CONTENTS_TAKEN],
      ['a domain that is gone', 'NOT_FOUND', DOMAIN_GONE],
      ['any other refusal', 'INTERNAL', SUBDOMAIN_SAVE_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps all that was filled in', async (_label, code, sentence) => {
      await open({ CreateSubdomain: refusedWithCode(code, 'a message of the service') })
      fill('Label', 'staging')
      await addService('web')

      fireEvent.click(createButton())

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(form().getByLabelText('Label')).toHaveValue('staging')
      expect(entriesOf(servicesPart())).toEqual(['web'])
      expectSaveOn(createButton())
    })
  })
})
