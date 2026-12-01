import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  IconArrowUp,
  IconChevronUp,
  IconPen,
  IconPlug,
  IconPlus,
  IconTrash,
  IconUndo,
  IconUserPlus
} from '@/components/ui/icons'
import { SERVER_GONE } from '@/servers/messages'
import {
  SSH_COMMANDS_NEED_ADDRESS,
  SSH_COMMANDS_UNWRITABLE,
  SSH_USER_DELETE_UNAVAILABLE,
  SSH_USER_GONE,
  SSH_USER_IN_USE,
  SSH_USER_NAME_TAKEN,
  SSH_USER_REFUSED,
  SSH_USER_SAVE_UNAVAILABLE
} from '@/ssh/messages'

import { stubClipboard } from '../helpers/clipboard'
import { expectOnLineOf, fill, press } from '../helpers/forms'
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
import { renderRoute } from '../helpers/render'
import { sshEndpoint, sshServer, sshUser } from '../helpers/ssh'
import { findToast } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const PASSWORD = 'an-obviously-made-up-ssh-password'
const OTP = 'an-obviously-made-up-one-time-seed'

const FULL = sshUser(1, {
  logins: [['PUBLICKEY', 'KEYBOARD_INTERACTIVE'], ['PASSWORD']],
  passwordSecretId: 'sec-1',
  otpSecretId: 'sec-2',
  notes: 'Break glass.'
})

const withUsers = (users: readonly unknown[], overrides: Record<string, unknown> = {}) =>
  sshServer({ sshUsers: users, ...overrides })

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshServer: withUsers([FULL, sshUser(2)]), ...replies })
  const rendered = await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'SSH users' })

  return { stub, ...rendered }
}

const section = () => within(screen.getByRole('region', { name: 'SSH users' }))
const card = (name: string) => within(screen.getByRole('article', { name: `SSH user ${name}` }))
const button = (name: string) => screen.getByRole('button', { name })
const way = (number: number) => within(screen.getByRole('group', { name: `Way ${String(number)}` }))
const addStep = (number: number, method: string) => {
  fireEvent.change(screen.getByLabelText(`Add a step to way ${String(number)}`), { target: { value: method } })
}
const steps = (number: number) =>
  within(screen.getByRole('list', { name: `Steps of way ${String(number)}` }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

const sent = async (calls: readonly GraphQLCall[], name: string) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(1)
  })

  return callsOf(calls, name)[0]?.variables
}

describe('the SSH users of a server', () => {
  it('says there are none yet', async () => {
    await open({ SshServer: sshServer() })

    expect(section().getByRole('heading', { level: 2, name: 'SSH users' })).toBeInTheDocument()
    expect(section().getByText('No SSH users yet.')).toBeInTheDocument()
    expectIconButton(button('Add SSH user'), 'Add SSH user', IconUserPlus, 'primary')
    expect(section().queryByRole('article')).not.toBeInTheDocument()
    expect(section().queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows a card each: the ways to log in, the stored secrets masked, the notes', async () => {
    await open()

    expect(section().queryByText('No SSH users yet.')).not.toBeInTheDocument()
    expect(card('user-1').getByRole('heading', { level: 3, name: 'user-1' })).toBeInTheDocument()
    expect(
      within(card('user-1').getByRole('list', { name: 'Ways user-1 logs in' }))
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toStrictEqual(['Public key, then one-time code', 'Password'])
    expect(card('user-1').getByRole('group', { name: 'Password of user-1' })).toHaveTextContent('********')
    expect(card('user-1').getByText('Password', { selector: 'p' })).toBeInTheDocument()
    expect(card('user-1').getByRole('group', { name: 'One-time code secret of user-1' })).toHaveTextContent('********')
    expect(card('user-1').getByText('Break glass.')).toHaveClass('italic')
    expect(card('user-2').getByRole('group', { name: 'Password of user-2' })).toHaveTextContent('No password stored')
    expect(card('user-2').queryByRole('group', { name: 'One-time code secret of user-2' })).not.toBeInTheDocument()
    expect(card('user-2').queryByRole('region', { name: 'Commands of user-2' })).not.toBeInTheDocument()
    expect(card('user-2').queryByRole('alert')).not.toBeInTheDocument()
    expectIconButton(button('Show commands of user-1'), 'Show commands', IconPlug)
    expectIconButton(button('Edit SSH user user-1'), 'Edit user', IconPen)
    expectIconButton(button('Delete SSH user user-1'), 'Delete user', IconTrash)
  })

  it('reveals a one-time code secret of its own', async () => {
    const { stub } = await open({ RevealSecret: { data: { revealSecret: OTP } } })

    press('Show one-time code secret of user-1')

    await waitFor(() => {
      expect(card('user-1').getByRole('group', { name: 'One-time code secret of user-1' })).toHaveTextContent(OTP)
    })
    expect(callsOf(stub.calls, 'RevealSecret')[0]?.variables).toStrictEqual({ id: 'sec-2' })
  })
})

describe('the commands of a user', () => {
  it('open and close with their button, and need the address of the server', async () => {
    await open()
    expect(button('Show commands of user-1')).toHaveAttribute('aria-expanded', 'false')

    press('Show commands of user-1')

    expect(card('user-1').getByRole('region', { name: 'Commands of user-1' })).toHaveTextContent(SSH_COMMANDS_NEED_ADDRESS)
    expect(card('user-2').queryByRole('region', { name: 'Commands of user-2' })).not.toBeInTheDocument()
    expect(button('Hide commands of user-1')).toHaveAttribute('aria-expanded', 'true')
    expectIconButton(button('Hide commands of user-1'), 'Hide commands', IconChevronUp)

    press('Hide commands of user-1')

    expect(card('user-1').queryByRole('region', { name: 'Commands of user-1' })).not.toBeInTheDocument()
  })

  it('are boxes that copy as they are written', async () => {
    const clipboard = stubClipboard()
    await open({ SshServer: withUsers([FULL], { sshEndpoint: sshEndpoint() }) })

    press('Show commands of user-1')

    const commands = within(card('user-1').getByRole('region', { name: 'Commands of user-1' }))
    expect(commands.getAllByRole('button').map((copy) => copy.getAttribute('aria-label'))).toStrictEqual([
      'Copy Log in with public key, then one-time code of user-1',
      'Copy Log in with password of user-1',
      'Copy ~/.ssh/config of user-1'
    ])
    const command = "ssh -o PubkeyAuthentication=no -o PreferredAuthentications=password 'user-1@web1.example.test'"
    expect(commands.getByText(command)).toBeInTheDocument()

    press('Copy Log in with password of user-1')

    await findToast('Copied.')
    expect(clipboard.written).toEqual([command])
  })

  it('say so when none can be written', async () => {
    await open({ SshServer: withUsers([FULL], { name: 'two\nlines', sshEndpoint: sshEndpoint() }) })

    press('Show commands of user-1')

    expect(card('user-1').getByRole('alert')).toHaveTextContent(SSH_COMMANDS_UNWRITABLE)
  })
})

describe('the ways to log in, in the form', () => {
  const add = async () => {
    const opened = await open({ SshServer: sshServer(), CreateSshUser: { data: { createSshUser: { id: 'usr-3' } } } })
    press('Add SSH user')

    return opened
  }

  it('start with a public key alone, and say that any way is enough', async () => {
    await add()

    expect(screen.getByRole('group', { name: 'Ways to log in' })).toHaveTextContent(
      'Any one of these ways is enough. The steps of a way are asked in order.'
    )
    expect(steps(1)).toStrictEqual(['1. Public key'])
    expect(way(1).getByText('Way 1')).toBeInTheDocument()
    expectIconButton(button('Remove way 1'), 'Remove way', IconTrash)
    expectIconButton(button('Move step 1 of way 1 earlier'), 'Ask earlier', IconArrowUp, 'bare')
    expectOff(button('Move step 1 of way 1 earlier'))
    expectIconButton(button('Remove step 1 of way 1'), 'Remove step', IconTrash)
    expectIconButton(button('Add way to log in'), 'Add way to log in', IconPlus)
    expect(screen.queryByText('No step yet.')).not.toBeInTheDocument()
  })

  it('take steps in order, move one earlier, and offer only what can still be asked', async () => {
    await add()

    const offered = () =>
      [...screen.getByLabelText('Add a step to way 1').querySelectorAll('option')].map((option) => option.textContent)
    expect(offered()).toStrictEqual(['Choose what is asked next', 'Public key', 'Password', 'One-time code'])

    addStep(1, 'PASSWORD')
    addStep(1, 'KEYBOARD_INTERACTIVE')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. Password', '3. One-time code'])
    expect(offered()).toStrictEqual(['Choose what is asked next', 'Public key'])
    expect(screen.getByLabelText('Add a step to way 1')).toHaveValue('')

    expectOn(button('Move step 3 of way 1 earlier'))
    press('Move step 3 of way 1 earlier')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. One-time code', '3. Password'])

    press('Remove step 2 of way 1')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. Password'])
  })

  it('ignore the empty choice', async () => {
    await add()

    addStep(1, '')

    expect(steps(1)).toStrictEqual(['1. Public key'])
  })

  it('add a way with no step, up to eight, and remove one', async () => {
    await add()

    press('Add way to log in')

    expect(way(2).getByText('No step yet.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Steps of way 2' })).not.toBeInTheDocument()

    addStep(2, 'PASSWORD')
    press('Remove way 1')

    expect(steps(1)).toStrictEqual(['1. Password'])
    expect(screen.queryByRole('group', { name: 'Way 2' })).not.toBeInTheDocument()

    for (let count = 1; count < 8; count += 1) press('Add way to log in')

    expectOff(button('Add way to log in'))
  })

  it('are checked before a save, and the sentence goes at the next change', async () => {
    const { stub } = await add()
    fill('Username', 'ada')
    press('Add way to log in')

    press('Save new SSH user')

    expect(await screen.findByRole('alert')).toHaveTextContent('Every way to log in needs at least one step.')
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)

    addStep(2, 'PASSWORD')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    press('Save new SSH user')
    expect(await sent(stub.calls, 'CreateSshUser')).toMatchObject({ input: { logins: [['PUBLICKEY'], ['PASSWORD']] } })
  })
})

describe('adding an SSH user', () => {
  it('sends the name, the ways and no secret that was not typed, closes, and reads the server again', async () => {
    const { stub } = await open({
      SshServer: [sshServer(), withUsers([sshUser(3)])],
      CreateSshUser: { data: { createSshUser: { id: 'usr-3' } } }
    })
    press('Add SSH user')
    expect(screen.getByRole('group', { name: 'New SSH user' })).toBeInTheDocument()
    expectSaveButton(button('Save new SSH user'), 'Save new SSH user')
    expectFormCross(button('Cancel SSH user form'), 'Cancel')
    expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove one-time code secret' })).not.toBeInTheDocument()

    fill('Username', ' ada ')
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: { idServer: 'srv-1', username: 'ada', notes: null, logins: [['PUBLICKEY']] }
    })
    expect(await screen.findByRole('article', { name: 'SSH user user-3' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('sends the secrets typed, hidden unless shown', async () => {
    const { stub } = await open({
      SshServer: sshServer(),
      CreateSshUser: { data: { createSshUser: { id: 'usr-3' } } }
    })
    press('Add SSH user')
    expectPasswordToggle(screen.getByLabelText('Password'), 'SSH password')
    expectPasswordToggle(screen.getByLabelText('One-time code secret'), 'one-time code secret')
    expect(screen.getByText('Optional. It is stored encrypted and can be revealed later.')).toBeInTheDocument()
    expect(screen.getByText('Optional: the seed or the recovery codes behind the one-time code.')).toBeInTheDocument()

    fill('Username', 'ada')
    fill('Password', PASSWORD)
    fill('One-time code secret', OTP)
    fill('Notes', 'n')
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: { idServer: 'srv-1', username: 'ada', notes: 'n', logins: [['PUBLICKEY']], password: PASSWORD, otp: OTP }
    })
  })

  it.each([
    ['BAD_USER_INPUT', SSH_USER_REFUSED],
    ['CONFLICT', SSH_USER_NAME_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SSH_USER_SAVE_UNAVAILABLE]
  ])('keeps the form, empties the secrets and says its own sentence for %s', async (code, sentence) => {
    await open({ SshServer: sshServer(), CreateSshUser: refusedWithCode(code, 'a message of the service') })
    press('Add SSH user')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    fill('Username', 'ada')
    fill('Password', PASSWORD)
    fill('One-time code secret', OTP)
    press('Save new SSH user')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.getByLabelText('Username')).toHaveValue('ada')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('One-time code secret')).toHaveValue('')
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Add SSH user')

    press('Cancel SSH user form')

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)
  })
})

describe('editing an SSH user', () => {
  const UPDATED = { data: { updateSshUser: { id: 'usr-1' } } }

  it('holds what is saved and no secret, one form at a time', async () => {
    await open()

    press('Edit SSH user user-1')

    expect(screen.getByLabelText('Username')).toHaveValue('user-1')
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('Break glass.')
    expect(steps(1)).toStrictEqual(['1. Public key', '2. One-time code'])
    expect(steps(2)).toStrictEqual(['1. Password'])
    expect(screen.getByText('A password is stored. Leave this empty to keep it, or type a new one.')).toBeInTheDocument()
    expect(screen.getByText('A secret is stored. Leave this empty to keep it, or type a new one.')).toBeInTheDocument()
    expect(card('user-1').queryByRole('group', { name: 'Password of user-1' })).not.toBeInTheDocument()
    // The keys stay under the form.
    expect(card('user-1').getByRole('region', { name: 'Keys of user-1' })).toBeInTheDocument()

    press('Edit SSH user user-2')

    expect(screen.getByLabelText('Username')).toHaveValue('user-2')
    expect(card('user-1').getByRole('group', { name: 'Password of user-1' })).toBeInTheDocument()
    press('Add SSH user')
    expect(card('user-2').queryByLabelText('Username')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Username')).toHaveValue('')
  })

  it('sends no secret that was left alone, closes, and reads the server again', async () => {
    const { stub } = await open({
      UpdateSshUser: UPDATED,
      SshServer: [withUsers([FULL]), withUsers([sshUser(1, { username: 'renamed' })])]
    })
    press('Edit SSH user user-1')
    expectSaveButton(button('Save SSH user'), 'Save SSH user')

    fill('Username', 'renamed')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: {
        username: 'renamed',
        notes: 'Break glass.',
        logins: [['PUBLICKEY', 'KEYBOARD_INTERACTIVE'], ['PASSWORD']]
      }
    })
    expect(await screen.findByRole('article', { name: 'SSH user renamed' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('removes the stored secrets, each taken back before the save if wished', async () => {
    const { stub } = await open({ UpdateSshUser: UPDATED })
    press('Edit SSH user user-1')
    expectIconButton(button('Remove password'), 'Remove password', IconTrash)
    expectOnLineOf(button('Remove password'), screen.getByLabelText('Password'))
    expectOnLineOf(button('Remove one-time code secret'), screen.getByLabelText('One-time code secret'))
    fill('Password', 'typed and then removed')

    press('Remove password')

    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('The password will be removed when you save.')
    expectIconButton(button('Keep password'), 'Keep password', IconUndo)
    press('Keep password')
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    press('Remove password')
    press('Remove one-time code secret')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toMatchObject({ input: { password: null, otp: null } })
  })

  it.each([
    ['BAD_USER_INPUT', SSH_USER_REFUSED],
    ['CONFLICT', SSH_USER_NAME_TAKEN],
    ['NOT_FOUND', SSH_USER_GONE],
    ['INTERNAL', SSH_USER_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s', async (code, sentence) => {
    await open({ UpdateSshUser: refusedWithCode(code, 'x') })
    press('Edit SSH user user-1')

    press('Save SSH user')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Edit SSH user user-1')

    press('Cancel SSH user form')

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'UpdateSshUser')).toHaveLength(0)
  })
})

describe('deleting an SSH user', () => {
  const ask = async (replies: GraphQLReplies = {}, name = 'user-1') => {
    const opened = await open(replies)
    press(`Delete SSH user ${name}`)

    return { ...opened, dialog: await screen.findByRole('alertdialog') }
  }
  const confirm = (dialog: HTMLElement) => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete SSH user' }))
  }
  const askAgain = async (name = 'user-1') => {
    press(`Delete SSH user ${name}`)
    confirm(await screen.findByRole('alertdialog'))
  }

  it('asks first, and says what goes', async () => {
    const { stub, dialog } = await ask()

    expect(within(dialog).getByRole('heading')).toHaveTextContent('Delete this SSH user?')
    expect(dialog).toHaveTextContent('user-1, their keys and their stored secrets will be deleted. This cannot be undone.')
    expectDeleteAnswers(dialog, 'Delete SSH user')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
    expect(callsOf(stub.calls, 'DeleteSshUser')).toHaveLength(0)
  })

  it('deletes, says it, and reads the server again', async () => {
    const { stub, dialog } = await ask({
      DeleteSshUser: { data: { deleteSshUser: true } },
      SshServer: [withUsers([FULL, sshUser(2)]), withUsers([sshUser(2)])]
    })

    confirm(dialog)

    await findToast('Deleted the user user-1.')
    await waitFor(() => {
      expect(screen.queryByRole('article', { name: 'SSH user user-1' })).not.toBeInTheDocument()
    })
    expect(callsOf(stub.calls, 'DeleteSshUser')[0]?.variables).toStrictEqual({ id: 'usr-1' })
  })

  it.each([
    ['CONFLICT', SSH_USER_IN_USE],
    ['NOT_FOUND', SSH_USER_GONE],
    ['INTERNAL', SSH_USER_DELETE_UNAVAILABLE]
  ])('says its own sentence for %s on the card of that user', async (code, sentence) => {
    const { stub, dialog } = await ask({ DeleteSshUser: refusedWithCode(code, 'a message of the service') })

    confirm(dialog)

    expect(await card('user-1').findByRole('alert')).toHaveTextContent(sentence)
    expect(card('user-2').queryByRole('alert')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
  })

  it('drops the sentence of a refusal when a form is opened, and when the next delete works', async () => {
    const { dialog } = await ask({
      DeleteSshUser: [refusedWithCode('CONFLICT', 'x'), refusedWithCode('CONFLICT', 'x'), { data: { deleteSshUser: true } }]
    })
    confirm(dialog)
    await card('user-1').findByRole('alert')

    press('Add SSH user')
    expect(card('user-1').queryByRole('alert')).not.toBeInTheDocument()

    await askAgain()
    await card('user-1').findByRole('alert')
    await askAgain()

    await findToast('Deleted the user user-1.')
    // The next read still answers the user: the sentence goes because the delete worked, not because the card did.
    expect(card('user-1').queryByRole('alert')).not.toBeInTheDocument()
  })
})
