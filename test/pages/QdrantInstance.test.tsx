import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { columnsOf } from '../helpers/credentials'
import { press } from '../helpers/forms'
import { stubGraphQL } from '../helpers/graphql'
import { account, appDatabase, appUser, instanceDetail } from '../helpers/instances'
import { renderRoute } from '../helpers/render'

/** A Qdrant instance with a management API key and a collection with one key of its own. */
const open = async () => {
  stubGraphQL({
    DbInstance: instanceDetail(1, {
      engine: 'QDRANT',
      accounts: [account(1, { username: 'ci' })],
      appDatabases: [appDatabase(1, [appUser(1, { username: 'reader' })], { name: 'docs' })]
    })
  })
  await renderRoute('/instances/ins-1')
  await screen.findByRole('heading', { level: 1, name: 'Instance 1' })
}

describe('the page of a Qdrant instance', () => {
  it('names its credentials API keys, with no user name and no password', async () => {
    await open()

    const accounts = screen.getByRole('table', { name: 'Instance accounts' })
    expect(columnsOf(accounts)).toEqual(expect.arrayContaining(['Key name', 'API key']))
    expect(columnsOf(accounts)).not.toContain('User')
    expect(columnsOf(accounts)).not.toContain('Password')
    expect(within(accounts).getByRole('group', { name: 'API key of ci' })).toBeInTheDocument()
    expect(within(accounts).getByRole('button', { name: 'Show API key of ci' })).toBeInTheDocument()
    expect(within(accounts).getByRole('button', { name: 'Copy API key of ci' })).toBeInTheDocument()
  })

  it('names its application databases collections', async () => {
    await open()

    expect(screen.getByRole('region', { name: 'Collections' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add collection' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Instance collections' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add API key to docs' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Rename collection docs' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete collection docs' })).toBeInTheDocument()

    const keys = screen.getByRole('table', { name: 'API keys of docs' })
    expect(within(keys).getByRole('button', { name: 'Edit API key reader' })).toBeInTheDocument()
    expect(within(keys).getByRole('button', { name: 'Delete API key reader' })).toBeInTheDocument()
  })

  it('asks for a key name and an API key, with no authentication database and no host part', async () => {
    await open()

    press('Add account')

    expect(screen.getByLabelText('Key name')).toBeInTheDocument()
    expect(screen.getByLabelText('API key')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show account API key' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Authentication database')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Host part')).not.toBeInTheDocument()
  })
})
