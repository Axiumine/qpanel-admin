import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { IconLink, IconUnlink, IconX } from '@/components/ui/icons'
import { NOTHING_MATCHES, SEARCH_UNAVAILABLE, SEARCHING } from '@/components/ui/SearchPicker'
import { SSH_LINK_GONE, SSH_LINK_REFUSED, SSH_LINK_UNAVAILABLE } from '@/ssh/messages'
import { SSH_IDENTITIES_PER_USER_MAX } from '@/ssh/schemas'

import { press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { linkedIdentity, sshIdentity, sshIdentityPage, sshServer, sshUser } from '../helpers/ssh'
import { shownToasts } from '../helpers/toasts'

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
const picker = () => screen.findByRole('combobox', { name: 'Identity to link to user-1' })
const offered = () => screen.queryAllByRole('option').map((option) => option.textContent)
const pick = async (label: string) => {
  press('Link identity to user-1')
  fireEvent.click(await picker())
  fireEvent.click(await screen.findByRole('option', { name: label }))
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
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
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

  it('offers only the ones not yet linked, asked when the list opens', async () => {
    const { stub } = await open()
    press('Link identity to user-1')
    const input = await picker()
    expect(callsOf(stub.calls, 'SshIdentityOptions')).toHaveLength(0)

    fireEvent.click(input)

    await screen.findByRole('option', { name: 'deploy-3' })
    expect(offered()).toStrictEqual(['deploy-3'])
    expect(screen.getByText('1 found.')).toBeInTheDocument()
    expect(await sent(stub.calls, 'SshIdentityOptions')).toStrictEqual({})
    expectIconButton(button('Cancel linking to user-1'), 'Cancel', IconX)

    press('Cancel linking to user-1')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('searches the identities, so that one past the first hundred can be linked', async () => {
    const { stub } = await open(LINKED, { SshIdentityOptions: sshIdentityPage([sshIdentity(1), sshIdentity(3)], 150) })
    press('Link identity to user-1')
    fireEvent.click(await picker())
    expect(await screen.findByText('Only the first 1 of 149 are listed: type more to narrow them.')).toBeInTheDocument()

    fireEvent.change(await picker(), { target: { value: 'ploy-3' } })

    expect(await sent(stub.calls, 'SshIdentityOptions', 2)).toStrictEqual({ search: 'ploy-3' })
  })

  it('links nothing while the arrows go through the list', async () => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: SET })
    press('Link identity to user-1')
    fireEvent.keyDown(await picker(), { key: 'ArrowDown' })
    await screen.findByRole('option', { name: 'deploy-3' })

    fireEvent.keyDown(await picker(), { key: 'ArrowDown' })

    expect(callsOf(stub.calls, 'SetSshUserIdentities')).toHaveLength(0)
  })

  it('links one, keeping the others, and reads the server again', async () => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: SET })

    await pick('deploy-3')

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
    ['BAD_USER_INPUT', SSH_LINK_REFUSED],
    ['NOT_FOUND', SSH_LINK_GONE],
    ['INTERNAL', SSH_LINK_UNAVAILABLE]
  ])('says why it was refused (%s), until the picker is used again', async (code, sentence) => {
    const { stub } = await open(LINKED, { SetSshUserIdentities: refusedWithCode(code, 'a message of the service') })

    press('Unlink identity deploy-1 from user-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)

    press('Link identity to user-1')
    // The toasts are outside the section: ask for them, not for the sentence inside it.
    await waitFor(() => {
      expect(shownToasts()).toStrictEqual([])
    })
  })

  it('forgets a refusal once a change works', async () => {
    await open(LINKED, { SetSshUserIdentities: [refusedWithCode('INTERNAL', 'a message of the service'), SET] })
    press('Unlink identity deploy-1 from user-1')
    await screen.findByRole('alert')

    press('Unlink identity deploy-1 from user-1')

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('takes one change at a time', async () => {
    let answer: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      answer = resolve
    })
    const { stub } = await open(LINKED, { SetSshUserIdentities: { ...SET, gate } })

    await pick('deploy-3')

    await sent(stub.calls, 'SetSshUserIdentities')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expectOff(button('Unlink identity deploy-1 from user-1'))

    answer()

    await waitFor(() => {
      expectOn(button('Unlink identity deploy-1 from user-1'))
    })
  })

  it('starts a second change from what the first one sent, until the server is read again', async () => {
    const read = sshServer({ sshUsers: [sshUser(1, { identities: LINKED })] })
    const { stub } = await open(LINKED, { SshServer: [read, { pending: true }], SetSshUserIdentities: SET })
    press('Unlink identity deploy-1 from user-1')
    await sent(stub.calls, 'SshServer', 2)

    press('Unlink identity deploy-2 from user-1')

    expect(await sent(stub.calls, 'SetSshUserIdentities', 2)).toStrictEqual({ idSshUser: 'usr-1', idIdentities: [] })
  })

  it('links no seventeenth, and says why', async () => {
    await open(Array.from({ length: SSH_IDENTITIES_PER_USER_MAX }, (_, index) => linkedIdentity(index + 1)))

    expectOff(button('Link identity to user-1'))
    expect(section().getByText('A user has at most 16 shared identities.')).toBeInTheDocument()
  })

  it('links a sixteenth', async () => {
    await open(Array.from({ length: SSH_IDENTITIES_PER_USER_MAX - 1 }, (_, index) => linkedIdentity(index + 1)))

    expectOn(button('Link identity to user-1'))
    expect(section().queryByText('A user has at most 16 shared identities.')).not.toBeInTheDocument()
  })

  it('says when there is no other to link', async () => {
    await open(LINKED, { SshIdentityOptions: sshIdentityPage([sshIdentity(1), sshIdentity(2)]) })
    press('Link identity to user-1')

    fireEvent.click(await picker())

    expect(await screen.findByText(NOTHING_MATCHES)).toBeInTheDocument()
    expect(offered()).toStrictEqual([])
  })

  it('says it is searching', async () => {
    await open(LINKED, { SshIdentityOptions: { pending: true } })
    press('Link identity to user-1')

    fireEvent.click(await picker())

    expect(screen.getByText(SEARCHING)).toBeInTheDocument()
  })

  it('says its own sentence when it cannot search them', async () => {
    await open(LINKED, { SshIdentityOptions: refusedWithCode('INTERNAL', 'a message of the service') })
    press('Link identity to user-1')

    fireEvent.click(await picker())

    expect(await screen.findByRole('alert')).toHaveTextContent(SEARCH_UNAVAILABLE)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('drops the failure of one search as soon as the next is asked', async () => {
    const { stub } = await open(LINKED, {
      SshIdentityOptions: [refusedWithCode('INTERNAL', 'a message of the service'), { pending: true }]
    })
    press('Link identity to user-1')
    fireEvent.click(await picker())
    await screen.findAllByText(SEARCH_UNAVAILABLE)

    fireEvent.change(await picker(), { target: { value: 'dep' } })

    await sent(stub.calls, 'SshIdentityOptions', 2)
    expect(await screen.findByText(SEARCHING)).toBeInTheDocument()
    expect(screen.queryByText(SEARCH_UNAVAILABLE)).not.toBeInTheDocument()
  })

  it('asks for them again each time the list opens', async () => {
    const { stub } = await open()
    press('Link identity to user-1')
    fireEvent.click(await picker())
    await screen.findByRole('option', { name: 'deploy-3' })
    press('Cancel linking to user-1')
    press('Link identity to user-1')

    fireEvent.click(await picker())

    await sent(stub.calls, 'SshIdentityOptions', 2)
  })
})
