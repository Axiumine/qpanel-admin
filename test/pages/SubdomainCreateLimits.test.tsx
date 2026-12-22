import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { domainReply } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import { stubGraphQL } from '../helpers/graphql'
import { expectOff, expectOn } from '../helpers/icons'
import { FAKE_PASSWORD, instanceDatabases, instanceOptions } from '../helpers/instances'
import { renderRoute } from '../helpers/render'
import { serverOptions } from '../helpers/servers'

// Two instead of fifty: filling fifty forms would test nothing more.
vi.mock('@/domains/limits', () => ({ SUBDOMAIN_LIST_MAX: 2 }))

const SHOP = { id: 'db-1', name: 'shop', users: [['usr-1', 'app'] as const, ['usr-2', 'reports'] as const] }

const open = async () => {
  stubGraphQL({
    Domain: domainReply({ subdomains: [] }),
    ServerOptions: serverOptions(),
    DbInstanceOptions: instanceOptions([['Main PostgreSQL', 'POSTGRES']]),
    InstanceDatabases: instanceDatabases(1, 'POSTGRES', [SHOP], 'STANDALONE', 'Main PostgreSQL')
  })
  await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })
  press('Add subdomain')
}

const form = () => within(screen.getByRole('group', { name: 'New subdomain' }))
const button = (name: string) => form().getByRole('button', { name })
const choose = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}
const chooseInstance = async () => {
  await screen.findByRole('option', { name: 'Main PostgreSQL (PostgreSQL)' })
  choose('Instance', 'ins-1')
}
const closed = async (saveButton: string) => {
  await waitFor(() => {
    expect(screen.queryByRole('button', { name: saveButton })).not.toBeInTheDocument()
  })
}

describe('the lists of a new subdomain', () => {
  it('takes at most fifty of each in one save', async () => {
    const limits = await vi.importActual<typeof import('@/domains/limits')>('@/domains/limits')

    expect(limits.SUBDOMAIN_LIST_MAX).toBe(50)
  })

  it('adds no service past the limit, and says so', async () => {
    await open()
    const add = async (name: string) => {
      press('Add a service')
      fill('Name', name)
      press('Save this service')
      await closed('Save this service')
    }
    await add('web')
    expectOn(button('Add a service'))
    expect(form().queryByText(/in one save/)).not.toBeInTheDocument()

    await add('api')

    expectOff(button('Add a service'))
    expect(form().getByText('At most 2 services in one save: add the rest after it.')).toBeInTheDocument()
    press('Add a service')
    expect(screen.queryByRole('button', { name: 'Save this service' })).not.toBeInTheDocument()
    expectOn(button('Link an existing user'))
    expectOn(button('Add a new database user'))

    press('Remove service web from the new subdomain')

    expectOn(button('Add a service'))
    expect(form().queryByText(/in one save/)).not.toBeInTheDocument()
  })

  it('links no existing user past the limit, and says so', async () => {
    await open()
    const link = async (idUser: string) => {
      press('Link an existing user')
      await chooseInstance()
      await screen.findByLabelText('User')
      choose('User', idUser)
      press('Save linked user')
      await closed('Save linked user')
    }
    await link('usr-1')
    expectOn(button('Link an existing user'))

    await link('usr-2')

    expectOff(button('Link an existing user'))
    expect(form().getByText('At most 2 existing users in one save: add the rest after it.')).toBeInTheDocument()
    expectOn(button('Add a new database user'))
    expectOn(button('Add a service'))
  })

  it('adds no new user past the limit, and says so', async () => {
    await open()
    const add = async (username: string) => {
      press('Add a new database user')
      await chooseInstance()
      await screen.findByLabelText('Database')
      choose('Database', 'db-1')
      fill('Username', username)
      fill('Password', FAKE_PASSWORD)
      press('Save this user')
      await closed('Save this user')
    }
    await add('first')
    expectOn(button('Add a new database user'))

    await add('second')

    expectOff(button('Add a new database user'))
    expect(form().getByText('At most 2 new users in one save: add the rest after it.')).toBeInTheDocument()
    expectOn(button('Link an existing user'))
    expectOn(button('Add a service'))
  })
})
