import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  SSH_IDENTITIES_LOAD_UNAVAILABLE,
  SSH_IDENTITY_DELETE_UNAVAILABLE,
  SSH_IDENTITY_GONE,
  SSH_IDENTITY_IN_USE,
  SSH_IDENTITY_LABEL_TAKEN,
  SSH_IDENTITY_REFUSED,
  SSH_IDENTITY_SAVE_UNAVAILABLE
} from '@/ssh/messages'

import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectFormCross, expectIconButton, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { sshIdentity, sshIdentityPage } from '../helpers/ssh'
import { findErrorToast, findToast } from '../helpers/toasts'

const PRIVATE_KEY = '-----BEGIN MADE UP-----\nnot a key at all\n-----END MADE UP-----\n'
const PUBLIC_KEY = 'ssh-ed25519 AAAAmadeup'

const DEPLOY = sshIdentity(1, {
  kind: 'SECURITY_KEY',
  publicKey: PUBLIC_KEY,
  location: '~/.ssh/id_deploy',
  privateKeySecretId: 'sec-1',
  passphraseSecretId: 'sec-2',
  pinSecretId: 'sec-3',
  userCount: 1
})
const BACKUP = sshIdentity(2, { userCount: 3 })
const SPARE = sshIdentity(3)

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const sent = async (calls: readonly GraphQLCall[], name: string, count = 1) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })

  return callsOf(calls, name)[count - 1]?.variables
}

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshIdentities: sshIdentityPage([DEPLOY, BACKUP, SPARE]), ...replies })
  const rendered = await renderRoute('/ssh-identities')
  await screen.findByRole('article', { name: 'Identity deploy-1' })

  return { stub, ...rendered }
}

const button = (name: string) => screen.getByRole('button', { name })
const identity = (label: string) => within(screen.getByRole('article', { name: `Identity ${label}` }))
const confirmDelete = async () => {
  fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete identity' }))
}

describe('the page of the SSH identities', () => {
  it('asks the resource service for the first page', async () => {
    const { stub } = await open()

    expect(screen.getByRole('heading', { level: 1, name: 'SSH identities' })).toBeInTheDocument()
    expect(callsOf(stub.calls, 'SshIdentities')[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { search: null, limit: 25, offset: 0 }
    })
  })

  it('shows each with its kind, how many users have it, its public texts and its stored secrets', async () => {
    await open()

    expect(identity('deploy-1').getByText('Security key (passkey)')).toBeInTheDocument()
    expect(identity('deploy-1').getByText('Used by 1 user')).toBeInTheDocument()
    expect(identity('deploy-2').getByText('Used by 3 users')).toBeInTheDocument()
    expect(identity('deploy-3').getByText('Used by 0 users')).toBeInTheDocument()
    expect(identity('deploy-1').getByText('~/.ssh/id_deploy')).toBeInTheDocument()
    expect(identity('deploy-1').getByText(PUBLIC_KEY)).toBeInTheDocument()
    for (const name of ['Private key of deploy-1', 'Passphrase of deploy-1', 'PIN of deploy-1']) {
      expect(identity('deploy-1').getByRole('group', { name })).toHaveTextContent('********')
    }
    expect(identity('deploy-3').queryByRole('group')).not.toBeInTheDocument()
    expectIconButton(button('New SSH identity'), 'New SSH identity', IconPlus, 'primary')
    expectIconButton(button('Edit identity deploy-1'), 'Edit identity', IconPen)
    expectIconButton(button('Delete identity deploy-1'), 'Delete identity', IconTrash)
    expect(screen.queryByText('No identities found.')).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the identities…')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'New identity' })).not.toBeInTheDocument()
  })

  it('draws the list', async () => {
    await open()

    expect(screen.getByRole('main')).toMatchSnapshot()
  })

  it('reveals a secret by its id', async () => {
    const { stub } = await open({ RevealSecret: { data: { revealSecret: PRIVATE_KEY } } })

    press('Show private key of deploy-1')

    await waitFor(() => {
      expect(identity('deploy-1').getByRole('group', { name: 'Private key of deploy-1' })).toHaveTextContent('not a key at all')
    })
    expect(callsOf(stub.calls, 'RevealSecret')[0]?.variables).toStrictEqual({ id: 'sec-1' })
  })

  it('says it is loading until it is read', async () => {
    stubGraphQL({ SshIdentities: { pending: true } })
    await renderRoute('/ssh-identities')

    expect(await screen.findByText('Loading the identities…')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says its own sentence when it cannot read them', async () => {
    stubGraphQL({ SshIdentities: refusedWithCode('INTERNAL', 'a message of the service') })
    await renderRoute('/ssh-identities')

    expect(await screen.findByRole('alert')).toHaveTextContent(SSH_IDENTITIES_LOAD_UNAVAILABLE)
    expect(screen.queryByText('Loading the identities…')).not.toBeInTheDocument()
    expect(screen.queryByText('No identities found.')).not.toBeInTheDocument()
  })

  it('says nothing of emptiness of an empty page of a list that has identities', async () => {
    stubGraphQL({ SshIdentities: sshIdentityPage([], 25) })
    await renderRoute('/ssh-identities')

    expect(await screen.findByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.queryByText('No identities found.')).not.toBeInTheDocument()
  })

  it('says when there is none', async () => {
    stubGraphQL({ SshIdentities: sshIdentityPage([]) })
    await renderRoute('/ssh-identities')

    expect(await screen.findByText('No identities found.')).toBeInTheDocument()
  })

  it('asks the service again each time it is opened', async () => {
    const { stub } = await open()

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    fireEvent.click(screen.getByRole('link', { name: 'SSH identities' }))
    await screen.findByRole('article', { name: 'Identity deploy-1' })

    await sent(stub.calls, 'SshIdentities', 2)
  })

  it('goes through the pages, and a search starts again from the first', async () => {
    const { stub } = await open({ SshIdentities: sshIdentityPage([DEPLOY], 60) })

    press('Next page')
    expect(await sent(stub.calls, 'SshIdentities', 2)).toStrictEqual({ search: null, limit: 25, offset: 25 })
    await screen.findByText('26–26 of 60')

    fill('Search identities', '  dep ')
    press('Search identities now')

    expect(await sent(stub.calls, 'SshIdentities', 3)).toStrictEqual({ search: 'dep', limit: 25, offset: 0 })
  })
})

describe('a new identity', () => {
  const openForm = async (replies: GraphQLReplies = {}) => {
    const rendered = await open(replies)
    press('New SSH identity')
    expect(screen.getByLabelText('Label')).toHaveFocus()

    return rendered
  }

  it('is asked in a form that the cross leaves', async () => {
    await openForm()

    expect(screen.getByRole('group', { name: 'New identity' })).toBeInTheDocument()
    expectFormCross(button('Cancel key form'), 'Cancel')
    expectSaveButton(button('Save new identity'), 'Save new identity')

    press('Cancel key form')
    expect(screen.queryByRole('group', { name: 'New identity' })).not.toBeInTheDocument()
  })

  it('is sent with its kind and what is typed, and the list is read again', async () => {
    const { stub } = await openForm({ CreateSshIdentity: { data: { createSshIdentity: { id: 'ide-9' } } } })
    fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'KEY' } })
    fill('Label', 'release')
    fill('Private key', PRIVATE_KEY)

    press('Save new identity')

    expect(await sent(stub.calls, 'CreateSshIdentity')).toStrictEqual({
      input: { kind: 'KEY', label: 'release', publicKey: null, location: null, privateKey: PRIVATE_KEY }
    })
    await sent(stub.calls, 'SshIdentities', 2)
    expect(screen.queryByRole('group', { name: 'New identity' })).not.toBeInTheDocument()
  })

  it.each([
    ['BAD_USER_INPUT', SSH_IDENTITY_REFUSED],
    ['CONFLICT', SSH_IDENTITY_LABEL_TAKEN],
    ['INTERNAL', SSH_IDENTITY_SAVE_UNAVAILABLE]
  ])('keeps the form and says why it was refused (%s)', async (code, sentence) => {
    await openForm({ CreateSshIdentity: refusedWithCode(code, 'a message of the service') })
    fill('Label', 'release')

    press('Save new identity')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.getByRole('group', { name: 'New identity' })).toBeInTheDocument()
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })
})

describe('a saved identity', () => {
  const UPDATED = { UpdateSshIdentity: { data: { updateSshIdentity: { id: 'ide-1' } } } }

  it('closes only its own form, not one opened while the service answered', async () => {
    let answer: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      answer = resolve
    })
    const { stub } = await open({ UpdateSshIdentity: { ...UPDATED.UpdateSshIdentity, gate } })
    press('Edit identity deploy-1')
    press('Save identity')
    await sent(stub.calls, 'UpdateSshIdentity')

    press('Edit identity deploy-2')
    answer()

    await sent(stub.calls, 'SshIdentities', 2)
    expect(screen.getByLabelText('Label')).toHaveValue('deploy-2')
  })

  it('is edited in place, its secrets empty, and its kind kept', async () => {
    const { stub } = await open(UPDATED)

    press('Edit identity deploy-1')

    expect(screen.queryByLabelText('Kind')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Label')).toHaveValue('deploy-1')
    expect(screen.getByLabelText('Public key')).toHaveValue(PUBLIC_KEY)
    expect(screen.getByLabelText('Key file location')).toHaveValue('~/.ssh/id_deploy')
    expect(screen.getByLabelText('Private key')).toHaveValue('')
    expect(screen.getByText('A passphrase is stored. Leave this empty to keep it.')).toBeInTheDocument()
    expect(screen.getByText('A PIN is stored. Leave this empty to keep it.')).toBeInTheDocument()
    expectSaveButton(button('Save identity'), 'Save identity')

    press('Remove private key')
    fill('Label', 'deploy-new')
    press('Save identity')

    expect(await sent(stub.calls, 'UpdateSshIdentity')).toStrictEqual({
      id: 'ide-1',
      input: { label: 'deploy-new', publicKey: PUBLIC_KEY, location: '~/.ssh/id_deploy', privateKey: null }
    })
    await sent(stub.calls, 'SshIdentities', 2)
    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
  })

  it('offers to remove only what is stored', async () => {
    await open()

    press('Edit identity deploy-3')

    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument()
    press('Cancel key form')
    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
  })

  it('says why it was refused', async () => {
    await open({ UpdateSshIdentity: refusedWithCode('NOT_FOUND', 'a message of the service') })
    press('Edit identity deploy-1')

    press('Save identity')

    expect(await screen.findByRole('alert')).toHaveTextContent(SSH_IDENTITY_GONE)
  })

  it('is deleted after a confirmation, and the list is read again', async () => {
    const { stub } = await open({ DeleteSshIdentity: { data: { deleteSshIdentity: true } } })

    press('Delete identity deploy-1')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this identity?' })
    expect(dialog).toHaveTextContent('deploy-1 and its stored secrets will be deleted. This cannot be undone.')
    expectDeleteAnswers(dialog, 'Delete identity')
    expect(callsOf(stub.calls, 'DeleteSshIdentity')).toHaveLength(0)
    await confirmDelete()

    expect(await sent(stub.calls, 'DeleteSshIdentity')).toStrictEqual({ id: 'ide-1' })
    await findToast('Deleted the identity deploy-1.')
    await sent(stub.calls, 'SshIdentities', 2)
  })

  it.each([
    ['CONFLICT', SSH_IDENTITY_IN_USE],
    ['NOT_FOUND', SSH_IDENTITY_GONE],
    ['INTERNAL', SSH_IDENTITY_DELETE_UNAVAILABLE]
  ])('says why it was not deleted (%s), until the next action', async (code, sentence) => {
    const { stub } = await open({ DeleteSshIdentity: refusedWithCode(code, 'a message of the service') })

    press('Delete identity deploy-1')
    await confirmDelete()

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    // A list that is behind is read again; with the service out of reach it stays on the screen.
    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshIdentities')).toHaveLength(code === 'INTERNAL' ? 1 : 2)
    })

    press('New SSH identity')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('forgets a refused delete once one works', async () => {
    await open({
      DeleteSshIdentity: [refusedWithCode('INTERNAL', 'a message of the service'), { data: { deleteSshIdentity: true } }]
    })

    press('Delete identity deploy-1')
    await confirmDelete()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    press('Delete identity deploy-1')
    await confirmDelete()

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
