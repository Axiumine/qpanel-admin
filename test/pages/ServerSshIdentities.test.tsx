import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { IconLink, IconUnlink, IconX } from '@/components/ui/icons'
import { SSH_IDENTITIES_LOAD_UNAVAILABLE, SSH_LINK_GONE, SSH_LINK_UNAVAILABLE } from '@/ssh/messages'

import { press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { linkedIdentity, sshIdentity, sshIdentityPage, sshServer, sshUser } from '../helpers/ssh'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const sent = async (calls: readonly GraphQLCall[], name: string, count = 1) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })

  return callsOf(calls, name)[count - 1]?.variables
}

const LINKED = [linkedIdentity(1, { location: '~/.ssh/id_deploy' }), linkedIdentity(2, { kind: 'CERTIFICATE' })]
const OPTIONS = sshIdentityPage([sshIdentity(1), sshIdentity(2), sshIdentity(3)])
const SET = { data: { setSshUserIdentities: { id: 'usr-1' } } }

const open = async (identities: readonly unknown[] = LINKED, replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    SshServer: sshServer({ sshUsers: [sshUser(1, { identities })] }),
    SshIdentityOptions: OPTIONS,
    ...replies
  })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'Shared identities of user-1' })

  return { stub }
}

const section = () => within(screen.getByRole('region', { name: 'Shared identities of user-1' }))
const button = (name: string) => screen.getByRole('button', { name })
const picker = () => screen.findByLabelText('Identity to link to user-1')
const pick = async (id: string) => {
  press('Link identity to user-1')
  fireEvent.change(await picker(), { target: { value: id } })
}

describe('the shared identities of an SSH user', () => {
  it('shows each with its kind and where its file is', async () => {
    await open()

    const first = within(section().getByRole('group', { name: 'Identity deploy-1' }))
    expect(first.getByText('Key file')).toBeInTheDocument()
    expect(first.getByText('~/.ssh/id_deploy')).toBeInTheDocument()
    const second = section().getByRole('group', { name: 'Identity deploy-2' })
    expect(within(second).getByText('Certificate')).toBeInTheDocument()
    expect(second.querySelector('.font-mono')).toBeNull()
    expectIconButton(button('Link identity to user-1'), 'Link identity', IconLink)
    expectIconButton(button('Unlink identity deploy-1 from user-1'), 'Unlink identity', IconUnlink, 'danger')
    expect(section().queryByText('No shared identities.')).not.toBeInTheDocument()
    expect(section().queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('draws the list with the picker open', async () => {
    await open()
    press('Link identity to user-1')
    await picker()

    expect(screen.getByRole('region', { name: 'Shared identities of user-1' })).toMatchSnapshot()
  })

  it('says there are none', async () => {
    await open([])

    expect(section().getByText('No shared identities.')).toBeInTheDocument()
  })

  it('offers only the ones not yet linked, asked when the picker opens', async () => {
    const { stub } = await open()
    expect(callsOf(stub.calls, 'SshIdentityOptions')).toHaveLength(0)

    press('Link identity to user-1')

    const select = (await picker()) as HTMLSelectElement
    expect([...select.options].map((option) => [option.value, option.textContent])).toStrictEqual([
      ['', 'Choose an identity'],
      ['ide-3', 'deploy-3']
    ])
    expectIconButton(button('Cancel linking to user-1'), 'Cancel', IconX)

    press('Cancel linking to user-1')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('links one, keeping the others, and reads the server again', async () => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: SET })

    await pick('ide-3')

    expect(await sent(stub.calls, 'SetSshUserIdentities')).toStrictEqual({
      idSshUser: 'usr-1',
      idIdentities: ['ide-1', 'ide-2', 'ide-3']
    })
    await sent(stub.calls, 'SshServer', 2)
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('unlinks one, keeping the others', async () => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: SET })

    press('Unlink identity deploy-1 from user-1')

    expect(await sent(stub.calls, 'SetSshUserIdentities')).toStrictEqual({ idSshUser: 'usr-1', idIdentities: ['ide-2'] })
    await sent(stub.calls, 'SshServer', 2)
  })

  it.each([
    ['BAD_USER_INPUT', SSH_LINK_GONE],
    ['NOT_FOUND', SSH_LINK_GONE],
    ['INTERNAL', SSH_LINK_UNAVAILABLE]
  ])('says why it was refused (%s), until the picker is used again', async (code, sentence) => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: refusedWithCode(code, 'a message of the service') })

    press('Unlink identity deploy-1 from user-1')

    expect(await section().findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)

    press('Link identity to user-1')
    expect(section().queryByText(sentence)).not.toBeInTheDocument()
  })

  it('forgets a refusal once a change works', async () => {
    await open(LINKED, { SetSshUserIdentities: [refusedWithCode('INTERNAL', 'a message of the service'), SET] })
    press('Unlink identity deploy-1 from user-1')
    await section().findByRole('alert')

    press('Unlink identity deploy-1 from user-1')

    await waitFor(() => {
      expect(section().queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('says when there is no other to link', async () => {
    await open(LINKED, { SshIdentityOptions: sshIdentityPage([sshIdentity(1), sshIdentity(2)]) })

    press('Link identity to user-1')

    expect(await screen.findByText('No other shared identity to link.')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('says it is loading the identities', async () => {
    await open(LINKED, { SshIdentityOptions: { pending: true } })

    press('Link identity to user-1')

    expect(await screen.findByText('Loading the identities…')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('says its own sentence when it cannot load them', async () => {
    await open(LINKED, { SshIdentityOptions: refusedWithCode('INTERNAL', 'a message of the service') })

    press('Link identity to user-1')

    expect(await section().findByRole('alert')).toHaveTextContent(SSH_IDENTITIES_LOAD_UNAVAILABLE)
    expect(screen.queryByText('Loading the identities…')).not.toBeInTheDocument()
  })

  it('asks for them again each time the picker opens', async () => {
    const { stub } = await open()
    press('Link identity to user-1')
    await picker()
    press('Cancel linking to user-1')
    press('Link identity to user-1')

    await sent(stub.calls, 'SshIdentityOptions', 2)
  })
})
