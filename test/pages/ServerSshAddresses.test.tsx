import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { IconArrowDown, IconArrowUp, IconPen, IconPlus, IconTrash, IconX } from '@/components/ui/icons'
import { SERVER_GONE } from '@/servers/messages'
import {
  SSH_ADDRESSES_LABEL_TAKEN,
  SSH_ADDRESSES_REFUSED,
  SSH_ADDRESSES_SAVE_UNAVAILABLE,
  SSH_HOST_KEY_DELETE_UNAVAILABLE,
  SSH_HOST_KEY_GONE,
  SSH_HOST_KEY_REFUSED,
  SSH_HOST_KEY_SAVE_UNAVAILABLE,
  SSH_HOST_KEY_TAKEN,
  SSH_KNOWN_HOSTS_UNAVAILABLE
} from '@/ssh/messages'
import { HOST_KEY_MESSAGE, SSH_ADDRESSES_MAX } from '@/ssh/schemas'

import { stubClipboard } from '../helpers/clipboard'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectIconButton, expectOff, expectOn, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { sshAddress, sshEndpoint, sshHostKey, sshServer, sshUser } from '../helpers/ssh'
import { findErrorToast, findToast, shownToasts } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const sent = async (calls: readonly GraphQLCall[], name: string, count = 1) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })

  return callsOf(calls, name)[count - 1]?.variables
}

const ADDRESSES = [sshAddress(1, { label: 'lan' }), sshAddress(2, { label: 'v6', host: '2001:db8::2', port: 2222 })]

const open = async (server: Record<string, unknown> = {}, replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshServer: sshServer({ sshEndpoint: sshEndpoint(), ...server }), ...replies })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'Host keys' })

  return { stub }
}

const button = (name: string) => screen.getByRole('button', { name })
const card = () => within(screen.getByRole('region', { name: 'Other SSH addresses' }))
const hostKeys = () => within(screen.getByRole('region', { name: 'Host keys' }))
const lines = () => within(card().getByRole('list', { name: 'Addresses' })).getAllByRole('listitem')

describe('the other addresses of a server', () => {
  it('are offered only for a server with an SSH address', async () => {
    await open({ sshEndpoint: null })

    expect(screen.queryByRole('region', { name: 'Other SSH addresses' })).not.toBeInTheDocument()
  })

  it('says there are none', async () => {
    await open()

    expect(card().getByText('No other address.')).toBeInTheDocument()
    expect(card().queryByRole('list')).not.toBeInTheDocument()
    expectIconButton(button('Edit other addresses'), 'Edit addresses', IconPen)
  })

  it('lists them in order, an IPv6 one in brackets', async () => {
    await open({ sshAddresses: ADDRESSES })

    expect(lines().map((line) => line.textContent)).toStrictEqual(['lan 10.0.0.1:22', 'v6 [2001:db8::2]:2222'])
    expect(card().queryByText('No other address.')).not.toBeInTheDocument()
  })

  const SET = { data: { setSshAddresses: [{ id: 'adr-9' }] } }

  it('are edited as one list: moved, removed, added, then saved', async () => {
    const { stub } = await open({ sshAddresses: ADDRESSES }, { SetSshAddresses: SET })
    press('Edit other addresses')

    expectIconButton(button('Cancel other addresses form'), 'Cancel', IconX)
    expect(screen.getByLabelText('Label of address 1')).toHaveValue('lan')
    expect(screen.getByLabelText('Host of address 2')).toHaveValue('2001:db8::2')
    expect(screen.getByLabelText('SSH port of address 2')).toHaveValue('2222')
    expectIconButton(button('Move address 1 down'), 'Move down', IconArrowDown)
    expectIconButton(button('Move address 2 up'), 'Move up', IconArrowUp)
    expectIconButton(button('Remove address 1'), 'Remove address', IconTrash)
    expectIconButton(button('Add address'), 'Add address', IconPlus)
    expectOff(button('Move address 1 up'))
    expectOff(button('Move address 2 down'))
    expectSaveButton(button('Save other addresses'), 'Save other addresses')
    expect(screen.getByRole('region', { name: 'Other SSH addresses' })).toMatchSnapshot()

    press('Add address')
    fill('Label of address 3', 'vpn')
    fill('Host of address 3', 'vpn.example.test')
    // From the middle, both ways: a move by the wrong number of places shows there and nowhere else.
    press('Move address 2 down')
    press('Move address 2 up')
    press('Remove address 3')
    press('Save other addresses')

    expect(await sent(stub.calls, 'SetSshAddresses')).toStrictEqual({
      idServer: 'srv-1',
      addresses: [
        { label: 'vpn', host: 'vpn.example.test', port: 22 },
        { label: 'lan', host: '10.0.0.1', port: 22 }
      ]
    })
    await sent(stub.calls, 'SshServer', 2)
    expect(screen.queryByLabelText('Label of address 1')).not.toBeInTheDocument()
  })

  it('starts the next edit from what was saved, until the server is read again', async () => {
    const read = sshServer({ sshEndpoint: sshEndpoint(), sshAddresses: ADDRESSES })
    const { stub } = await open({}, { SshServer: [read, { pending: true }], SetSshAddresses: SET })
    press('Edit other addresses')
    fill('Label of address 1', 'office')
    press('Save other addresses')
    await sent(stub.calls, 'SshServer', 2)

    press('Edit other addresses')

    expect(screen.getByLabelText('Label of address 1')).toHaveValue('office')
    expect(screen.getByLabelText('SSH port of address 2')).toHaveValue('2222')
  })

  it('takes no more than eight', async () => {
    await open({ sshAddresses: Array.from({ length: SSH_ADDRESSES_MAX - 1 }, (_, index) => sshAddress(index + 1)) })
    press('Edit other addresses')
    expectOn(button('Add address'))

    press('Add address')

    expectOff(button('Add address'))
  })

  it('says what is wrong with a field, and sends nothing', async () => {
    const { stub } = await open()
    press('Edit other addresses')
    press('Add address')

    press('Save other addresses')

    expect(await screen.findByText('Enter a label.')).toBeInTheDocument()
    expect(screen.getByLabelText('Host of address 1')).toHaveAttribute('aria-invalid', 'true')
    expect(callsOf(stub.calls, 'SetSshAddresses')).toHaveLength(0)
  })

  it('marks the one field that is wrong', async () => {
    await open()
    press('Edit other addresses')
    press('Add address')
    fill('Label of address 1', 'vpn')
    fill('Host of address 1', 'vpn.example.test')
    fill('SSH port of address 1', '0')

    press('Save other addresses')

    expect(await screen.findByText('Enter a port from 1 to 65535.')).toBeInTheDocument()
    expect(screen.getByLabelText('Label of address 1')).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByLabelText('Host of address 1')).toHaveAttribute('aria-invalid', 'false')
  })

  it.each([
    ['BAD_USER_INPUT', SSH_ADDRESSES_REFUSED],
    ['CONFLICT', SSH_ADDRESSES_LABEL_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SSH_ADDRESSES_SAVE_UNAVAILABLE]
  ])('keeps the form and says why it was refused (%s)', async (code, sentence) => {
    await open({ sshAddresses: ADDRESSES }, { SetSshAddresses: refusedWithCode(code, 'a message of the service') })
    press('Edit other addresses')

    press('Save other addresses')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.getByLabelText('Label of address 1')).toHaveValue('lan')
  })

  it('leaves the form with nothing sent', async () => {
    const { stub } = await open({ sshAddresses: ADDRESSES })
    press('Edit other addresses')

    press('Cancel other addresses form')

    expect(lines()).toHaveLength(2)
    expect(callsOf(stub.calls, 'SetSshAddresses')).toHaveLength(0)
  })
})

describe('the host keys of a server', () => {
  const KEYS = [sshHostKey(1), sshHostKey(2)]
  const ADDED = { AddSshHostKey: { data: { addSshHostKey: { id: 'hk-9' } } } }
  const LINE = 'ssh-ed25519 AAAAmadeup root@web1'

  const add = () => {
    press('Add host key')
    fill('Host key line', LINE)
    press('Save new host key')
  }

  const confirmDelete = async () => {
    press('Delete host key SHA256:made-up-1')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete host key' }))
  }

  it('takes a key line as typed, with no spelling check', async () => {
    await open({})

    press('Add host key')

    expect(screen.getByLabelText('Host key line')).toHaveAttribute('spellcheck', 'false')
  })

  it('says there is none', async () => {
    await open({ sshEndpoint: null })

    expect(hostKeys().getByText('No host key yet.')).toBeInTheDocument()
    expectIconButton(button('Add host key'), 'Add host key', IconPlus)
    expect(hostKeys().queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows each with its type, its fingerprint and its line', async () => {
    await open({ sshHostKeys: KEYS })

    const first = within(hostKeys().getByRole('group', { name: 'Host key SHA256:made-up-1' }))
    expect(first.getByText('ssh-ed25519')).toBeInTheDocument()
    expect(first.getByText('SHA256:made-up-1')).toBeInTheDocument()
    expect(first.getByText('ssh-ed25519 AAAAmadeup1')).toBeInTheDocument()
    expect(hostKeys().queryByText('No host key yet.')).not.toBeInTheDocument()
    expectIconButton(button('Delete host key SHA256:made-up-1'), 'Delete host key', IconTrash)
    expect(screen.getByRole('region', { name: 'Host keys' })).toMatchSnapshot()
  })

  const known = () => hostKeys().queryByRole('button', { name: 'Copy known_hosts lines' })

  it('offers the known_hosts lines of every address, to copy', async () => {
    const clipboard = stubClipboard()
    await open({ sshHostKeys: KEYS, sshAddresses: ADDRESSES })

    press('Copy known_hosts lines')

    const names = 'web1.example.test,10.0.0.1,[2001:db8::2]:2222'
    await waitFor(() => {
      expect(clipboard.written).toEqual([`${names} ssh-ed25519 AAAAmadeup1\n${names} ssh-ed25519 AAAAmadeup2`])
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['no key', { sshHostKeys: [] }],
    ['no address', { sshEndpoint: null, sshHostKeys: KEYS }]
  ])('has none to copy with %s', async (_label, server) => {
    await open(server)

    expect(known()).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says when they cannot be written', async () => {
    await open({ sshHostKeys: [sshHostKey(1, { publicKey: 'two\nlines' })] })

    expect(await screen.findByRole('alert')).toHaveTextContent(SSH_KNOWN_HOSTS_UNAVAILABLE)
    expect(known()).not.toBeInTheDocument()
  })

  it('adds a pasted line, and reads the server again', async () => {
    const { stub } = await open({}, ADDED)

    add()

    expect(await sent(stub.calls, 'AddSshHostKey')).toStrictEqual({ idServer: 'srv-1', publicKey: LINE })
    await sent(stub.calls, 'SshServer', 2)
    expect(screen.queryByLabelText('Host key line')).not.toBeInTheDocument()
  })

  it('can leave the form, which the cross does', async () => {
    await open()
    press('Add host key')
    expectIconButton(button('Cancel host key form'), 'Cancel', IconX)
    expectSaveButton(button('Save new host key'), 'Save new host key')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    press('Cancel host key form')

    expect(screen.queryByLabelText('Host key line')).not.toBeInTheDocument()
  })

  it('refuses a line that is no public key, and sends nothing', async () => {
    const { stub } = await open()
    press('Add host key')
    fill('Host key line', 'not a key')

    press('Save new host key')

    expect(await screen.findByText(HOST_KEY_MESSAGE)).toBeInTheDocument()
    expect(callsOf(stub.calls, 'AddSshHostKey')).toHaveLength(0)
  })

  it.each([
    ['BAD_USER_INPUT', SSH_HOST_KEY_REFUSED],
    ['CONFLICT', SSH_HOST_KEY_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SSH_HOST_KEY_SAVE_UNAVAILABLE]
  ])('keeps the form and says why it was refused (%s)', async (code, sentence) => {
    await open({}, { AddSshHostKey: refusedWithCode(code, 'a message of the service') })

    add()

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Host key line')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.getByLabelText('Host key line')).toHaveValue(LINE)
  })

  it('deletes one after a confirmation', async () => {
    const { stub } = await open({ sshHostKeys: KEYS }, { DeleteSshHostKey: { data: { deleteSshHostKey: true } } })
    press('Delete host key SHA256:made-up-1')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this host key?' })
    expect(dialog).toHaveTextContent(
      'The key with fingerprint SHA256:made-up-1 will no longer be recorded. This cannot be undone.'
    )
    expectDeleteAnswers(dialog, 'Delete host key')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete host key' }))

    expect(await sent(stub.calls, 'DeleteSshHostKey')).toStrictEqual({ id: 'hk-1' })
    await findToast('Deleted the host key.')
    await sent(stub.calls, 'SshServer', 2)
  })

  it.each([
    ['NOT_FOUND', SSH_HOST_KEY_GONE],
    ['INTERNAL', SSH_HOST_KEY_DELETE_UNAVAILABLE]
  ])('says why it was not deleted (%s), until the form is used', async (code, sentence) => {
    const { stub } = await open({ sshHostKeys: KEYS }, { DeleteSshHostKey: refusedWithCode(code, 'a message of the service') })

    await confirmDelete()

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    // Only a key that is gone already makes the page read again.
    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshServer')).toHaveLength(code === 'NOT_FOUND' ? 2 : 1)
    })

    press('Add host key')
    // The toasts are outside the card: ask for them, not for the sentence inside it.
    await waitFor(() => {
      expect(shownToasts()).toStrictEqual([])
    })
  })

  it('forgets a refused delete once one works', async () => {
    await open(
      { sshHostKeys: KEYS },
      {
        DeleteSshHostKey: [refusedWithCode('INTERNAL', 'a message of the service'), { data: { deleteSshHostKey: true } }]
      }
    )
    await confirmDelete()
    await screen.findByRole('alert')

    await confirmDelete()

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})

describe('the address the commands are written for', () => {
  const commands = async (server: Record<string, unknown>) => {
    await open({ sshUsers: [sshUser(1)], ...server })
    press('Show commands of user-1')

    return within(screen.getByRole('region', { name: 'Commands of user-1' }))
  }

  const command = (region: ReturnType<typeof within>) => region.getByText(/^ssh /).textContent

  it('is the main one, with no choice, for a server with no other', async () => {
    const region = await commands({})

    expect(region.queryByRole('combobox')).not.toBeInTheDocument()
    expect(command(region)).toContain("'user-1@web1.example.test'")
  })

  it('is chosen among the main one and the others', async () => {
    const region = await commands({ sshAddresses: ADDRESSES })
    const select = region.getByLabelText('Address to reach user-1') as HTMLSelectElement

    expect([...select.options].map((option) => option.textContent)).toStrictEqual([
      'Main address (web1.example.test)',
      'lan (10.0.0.1)',
      'v6 (2001:db8::2)'
    ])
    expect(command(region)).toContain("'user-1@web1.example.test'")

    fireEvent.change(select, { target: { value: 'adr-2' } })
    expect(select).toHaveValue('adr-2')
    expect(command(region)).toContain('ssh -p 2222 ')
    expect(command(region)).toContain("'user-1@2001:db8::2'")

    fireEvent.change(select, { target: { value: '' } })
    expect(command(region)).toContain("'user-1@web1.example.test'")
  })

  it('names the config block of another address apart from that of the main one', async () => {
    const region = await commands({ sshAddresses: ADDRESSES })
    const hostLine = () => region.getByText(/^Host /).textContent.split('\n')[0]
    expect(hostLine()).toBe('Host server-1-user-1')

    fireEvent.change(region.getByLabelText('Address to reach user-1'), { target: { value: 'adr-2' } })

    expect(hostLine()).toBe('Host server-1-via-v6-user-1')
  })
})
