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
import { SECRET_TOO_LONG } from '@/ssh/schemas'

import { stubClipboard } from '../helpers/clipboard'
import { expectOnLineOf, fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { held, refusedWithCode, stubGraphQL } from '../helpers/graphql'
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
import { sshEndpoint, sshLogin, sshServer, sshUser } from '../helpers/ssh'
import { findErrorToast, findToast } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const PASSWORD = 'an-obviously-made-up-ssh-password'
const OTP = 'an-obviously-made-up-one-time-seed'

const FULL = sshUser(1, {
  logins: [
    sshLogin(1, { methods: ['PUBLICKEY', 'KEYBOARD_INTERACTIVE'], otpSecretId: 'sec-2', notes: 'Break glass.' }),
    sshLogin(2, { methods: ['PASSWORD'], passwordSecretId: 'sec-1' })
  ]
})

/** Two ways with both secrets stored, each its own. */
const STORED = sshUser(1, {
  logins: [
    sshLogin(1, { methods: ['PUBLICKEY'], passwordSecretId: 'sec-1', otpSecretId: 'sec-2', notes: 'First.' }),
    sshLogin(2, { methods: ['PASSWORD'], passwordSecretId: 'sec-3', otpSecretId: 'sec-4', notes: 'Second.' })
  ]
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

const field = (label: string) => screen.getByLabelText(label)
const queryButton = (name: string) => screen.queryByRole('button', { name })
/** The boxes of the ways on a user's card, in order. */
const waysOf = (name: string) => within(card(name).getByRole('list', { name: `Ways ${name} logs in` })).getAllByRole('listitem')
/** The three fields a way has of its own, typed. */
const typeWay = (number: number, typed: { password?: string; otp?: string; notes?: string }) => {
  if (typed.password !== undefined) fill(`Password of way ${String(number)}`, typed.password)
  if (typed.otp !== undefined) fill(`One-time code secret of way ${String(number)}`, typed.otp)
  if (typed.notes !== undefined) fill(`Notes of way ${String(number)}`, typed.notes)
}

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

  it('shows a card each, with a box for each way to log in: its steps, its stored secrets masked and its note', async () => {
    await open()

    expect(section().queryByText('No SSH users yet.')).not.toBeInTheDocument()
    expect(card('user-1').getByRole('heading', { level: 3, name: 'user-1' })).toBeInTheDocument()
    expect(card('user-1').getByText('Ways to log in (any one)')).toBeInTheDocument()
    const [first, second, ...more] = waysOf('user-1') as [HTMLElement, HTMLElement]
    expect(more).toHaveLength(0)

    expect(first.firstElementChild).toHaveTextContent(/^Public key, then one-time code$/)
    expect(within(first).getByRole('group', { name: 'One-time code secret of user-1 (way 1)' })).toHaveTextContent('********')
    expect(within(first).getByText('Break glass.')).toHaveClass('italic')
    expect(within(first).queryByRole('group', { name: 'Password of user-1 (way 1)' })).not.toBeInTheDocument()
    expect(within(first).queryByText('Password', { selector: 'p' })).not.toBeInTheDocument()

    expect(second.firstElementChild).toHaveTextContent(/^Password$/)
    expect(within(second).getByRole('group', { name: 'Password of user-1 (way 2)' })).toHaveTextContent('********')
    expect(within(second).getByText('Password', { selector: 'div > p.text-xs' })).toBeInTheDocument()
    expect(within(second).queryByRole('group', { name: 'One-time code secret of user-1 (way 2)' })).not.toBeInTheDocument()
    expect(second.querySelector('.italic')).toBeNull()
    // The way holds its steps and the password's line, and nothing else.
    expect(second.children).toHaveLength(2)
    expect(first.children).toHaveLength(3)

    expect(waysOf('user-2').map((item) => item.textContent)).toStrictEqual(['Public key'])
    expect(card('user-2').queryByRole('region', { name: 'Commands of user-2' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expectIconButton(button('Show commands of user-1'), 'Show commands', IconPlug)
    expectIconButton(button('Edit SSH user user-1'), 'Edit user', IconPen)
    expectIconButton(button('Delete SSH user user-1'), 'Delete user', IconTrash)
  })

  it.each([
    ['asks a password and stores none', { methods: ['PUBLICKEY', 'PASSWORD'] }, 'No password stored'],
    ['asks a password and stores one', { methods: ['PASSWORD'], passwordSecretId: 'sec-1' }, '********'],
    ['stores a password it does not ask', { methods: ['PUBLICKEY'], passwordSecretId: 'sec-1' }, '********']
  ])('has a line for the password of a way that %s', async (_label, login, says) => {
    await open({ SshServer: withUsers([sshUser(1, { logins: [sshLogin(1, login)] })]) })

    expect(card('user-1').getByRole('group', { name: 'Password of user-1 (way 1)' })).toHaveTextContent(says)
    expect(card('user-1').getByText('Password', { selector: 'div > p.text-xs' })).toBeInTheDocument()
  })

  it.each([
    ['a public key alone', ['PUBLICKEY']],
    ['a one-time code', ['PUBLICKEY', 'KEYBOARD_INTERACTIVE']]
  ])('has no line for the password of a way that asks %s and stores none', async (_label, methods) => {
    await open({ SshServer: withUsers([sshUser(1, { logins: [sshLogin(1, { methods })] })]) })

    expect(card('user-1').queryByRole('group', { name: 'Password of user-1 (way 1)' })).not.toBeInTheDocument()
    expect(card('user-1').queryByText('No password stored')).not.toBeInTheDocument()
    expect(waysOf('user-1')[0]?.children).toHaveLength(1)
  })

  it.each([
    ['Show password of user-1 (way 1)', 'Password of user-1 (way 1)', 'sec-1'],
    ['Show one-time code secret of user-1 (way 1)', 'One-time code secret of user-1 (way 1)', 'sec-2'],
    ['Show password of user-1 (way 2)', 'Password of user-1 (way 2)', 'sec-3'],
    ['Show one-time code secret of user-1 (way 2)', 'One-time code secret of user-1 (way 2)', 'sec-4']
  ])('reveals the secret of its own way: %s', async (show, line, id) => {
    const { stub } = await open({ SshServer: withUsers([STORED]), RevealSecret: { data: { revealSecret: OTP } } })

    press(show)

    await waitFor(() => {
      expect(card('user-1').getByRole('group', { name: line })).toHaveTextContent(OTP)
    })
    expect(callsOf(stub.calls, 'RevealSecret').map((call) => call.variables)).toStrictEqual([{ id }])
    expect(card('user-1').getByRole('list', { name: 'Ways user-1 logs in' }).textContent?.split(OTP)).toHaveLength(2)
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

    expect(screen.getByRole('alert')).toHaveTextContent(SSH_COMMANDS_UNWRITABLE)
  })
})

describe('the ways to log in, in the form', () => {
  const add = async () => {
    const opened = await open({ SshServer: sshServer(), CreateSshUser: { data: { createSshUser: { id: 'usr-3' } } } })
    press('Add SSH user')
    expect(screen.getByLabelText('Username')).toHaveFocus()

    return opened
  }

  it('start with a public key alone, and say that any way is enough', async () => {
    await add()

    expect(screen.getByRole('group', { name: 'Ways to log in' })).toHaveTextContent(
      'Any one way is enough. The steps of a way are asked in order.'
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

  it('take the focus only when a way is added, not when the form of a saved user opens', async () => {
    await open({ SshServer: withUsers([STORED]) })

    press('Edit SSH user user-1')

    expect(screen.getByRole('group', { name: 'Ways to log in' })).not.toContainElement(document.activeElement as HTMLElement)
    press('Add way to log in')
    expect(screen.getByLabelText('Password of way 3')).toHaveFocus()
  })

  it('give each way its own password, one-time code secret and note, blank in a new way, with nothing to remove', async () => {
    await add()
    press('Add way to log in')
    expect(screen.getByLabelText('Password of way 2')).toHaveFocus()

    for (const number of [1, 2]) {
      const name = String(number)
      expect(way(number).getByLabelText(`Password of way ${name}`)).toHaveValue('')
      expect(way(number).getByLabelText(`One-time code secret of way ${name}`)).toHaveValue('')
      expect(way(number).getByLabelText(`Notes of way ${name}`)).toHaveValue('')
      expect(way(number).getByLabelText(`Notes of way ${name}`).tagName).toBe('TEXTAREA')
      expect(way(number).getByLabelText(`Password of way ${name}`)).toHaveAccessibleDescription(
        'Optional. It is stored encrypted and can be revealed later.'
      )
      expect(way(number).getByLabelText(`One-time code secret of way ${name}`)).toHaveAccessibleDescription(
        'Optional: the seed or the recovery codes behind the one-time code.'
      )
      expect(way(number).getByLabelText(`Password of way ${name}`)).toHaveAttribute('autocomplete', 'off')
      expect(way(number).getByLabelText(`One-time code secret of way ${name}`)).toHaveAttribute('autocomplete', 'off')
      expectPasswordToggle(field(`Password of way ${name}`), `password of way ${name}`)
      expectPasswordToggle(field(`One-time code secret of way ${name}`), `one-time code secret of way ${name}`)
      expect(queryButton(`Remove password of way ${name}`)).not.toBeInTheDocument()
      expect(queryButton(`Remove one-time code secret of way ${name}`)).not.toBeInTheDocument()
    }
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keep what is typed in a way, and how it is shown, with that way when another is removed', async () => {
    const { stub } = await add()
    fill('Username', 'ada')
    press('Add way to log in')
    press('Add way to log in')
    addStep(2, 'PASSWORD')
    addStep(3, 'KEYBOARD_INTERACTIVE')
    typeWay(1, { password: 'first password', otp: 'first seed', notes: 'First.' })
    typeWay(2, { password: PASSWORD, otp: OTP, notes: 'Second.' })
    typeWay(3, { notes: 'Third.' })
    press('Show password of way 2')
    const password = field('Password of way 2')
    const notes = field('Notes of way 2')

    press('Remove way 1')

    // The same fields, under the number their way has now.
    expect(field('Password of way 1')).toBe(password)
    expect(field('Notes of way 1')).toBe(notes)
    expect(password).toHaveValue(PASSWORD)
    expect(password).toHaveAttribute('type', 'text')
    expect(field('One-time code secret of way 1')).toHaveValue(OTP)
    expect(field('One-time code secret of way 1')).toHaveAttribute('type', 'password')
    expect(notes).toHaveValue('Second.')
    expect(field('Password of way 2')).toHaveValue('')
    expect(field('Password of way 2')).toHaveAttribute('type', 'password')
    expect(field('Notes of way 2')).toHaveValue('Third.')

    // A way added now takes none of what another holds.
    press('Add way to log in')
    expect(field('Password of way 3')).toHaveValue('')
    expect(field('Notes of way 3')).toHaveValue('')
    typeWay(3, { notes: 'Fourth.' })
    expect(field('Notes of way 2')).toHaveValue('Third.')
    addStep(3, 'PUBLICKEY')
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: {
        idServer: 'srv-1',
        username: 'ada',
        shell: null,
        notes: null,
        logins: [
          { methods: ['PASSWORD'], notes: 'Second.', password: PASSWORD, otp: OTP },
          { methods: ['KEYBOARD_INTERACTIVE'], notes: 'Third.' },
          { methods: ['PUBLICKEY'], notes: 'Fourth.' }
        ]
      }
    })
  })

  it('say what is wrong under the field of the way it is in, and send nothing until all of it is right', async () => {
    const { stub } = await add()
    fill('Username', 'ada')
    press('Add way to log in')
    addStep(2, 'PASSWORD')
    const long = 'p'.repeat(65_537)
    typeWay(1, { password: 'fine', notes: 'n'.repeat(10_001) })
    typeWay(2, { password: long, otp: long, notes: 'Fine.' })

    press('Save new SSH user')

    await waitFor(() => {
      expect(field('Notes of way 1')).toHaveAccessibleDescription('Use at most 10000 characters.')
    })
    expect(field('Notes of way 1')).toBeInvalid()
    for (const label of ['Password of way 2', 'One-time code secret of way 2']) {
      expect(field(label)).toBeInvalid()
      expect(field(label)).toHaveAccessibleDescription(SECRET_TOO_LONG)
    }
    for (const label of ['Password of way 1', 'One-time code secret of way 1', 'Notes of way 2'])
      expect(field(label)).toBeValid()
    expect(screen.getAllByRole('alert')).toHaveLength(3)
    // What was typed stays, to be put right.
    expect(field('Password of way 1')).toHaveValue('fine')
    expect(field('Password of way 2')).toHaveValue(long)

    typeWay(2, { password: 'short', otp: 'short' })
    press('Save new SSH user')

    await waitFor(() => {
      expect(screen.getAllByRole('alert')).toHaveLength(1)
    })
    expect(field('Password of way 2')).toBeValid()
    expect(field('Notes of way 1')).toBeInvalid()
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)

    typeWay(1, { notes: 'Short.' })
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toMatchObject({
      input: {
        logins: [
          { methods: ['PUBLICKEY'], notes: 'Short.', password: 'fine' },
          { methods: ['PASSWORD'], notes: 'Fine.', password: 'short', otp: 'short' }
        ]
      }
    })
  })

  it('say nothing of a removed way under a new one', async () => {
    await add()
    fill('Username', 'ada')
    press('Add way to log in')
    addStep(2, 'PASSWORD')
    typeWay(2, { password: 'p'.repeat(65_537) })
    press('Save new SSH user')
    await screen.findByRole('alert')

    press('Remove way 2')
    press('Add way to log in')

    expect(field('Password of way 2')).toBeValid()
    expect(field('Password of way 2')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keep what is wrong with a way under it when another is removed', async () => {
    const { stub } = await add()
    fill('Username', 'ada')
    press('Add way to log in')
    addStep(2, 'PASSWORD')
    press('Add way to log in')
    addStep(3, 'KEYBOARD_INTERACTIVE')
    typeWay(2, { password: 'p'.repeat(65_537) })
    press('Save new SSH user')
    await screen.findByRole('alert')

    press('Remove way 1')

    expect(field('Password of way 1')).toHaveAccessibleDescription(SECRET_TOO_LONG)
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)
  })

  it('say what is wrong with the ways and with their fields at once', async () => {
    const { stub } = await add()
    fill('Username', 'ada')
    press('Add way to log in')
    typeWay(1, { otp: 'o'.repeat(65_537) })

    press('Save new SSH user')

    await waitFor(() => {
      expect(field('One-time code secret of way 1')).toHaveAccessibleDescription(SECRET_TOO_LONG)
    })
    expect(screen.getByText('Every way to log in needs at least one step.')).toHaveAttribute('role', 'alert')
    expect(screen.getByRole('group', { name: 'Ways to log in' })).toHaveAttribute('data-invalid', '')
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)
  })

  it('take steps in order, move one earlier, and offer only what can still be asked', async () => {
    await add()

    const offered = () =>
      [...screen.getByLabelText('Add a step to way 1').querySelectorAll('option')].map((option) => option.textContent)
    expect(offered()).toStrictEqual([
      'Choose what is asked next',
      'Public key',
      'Password',
      'One-time code',
      'Kerberos (GSSAPI)',
      'Host-based'
    ])

    addStep(1, 'PASSWORD')
    addStep(1, 'KEYBOARD_INTERACTIVE')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. Password', '3. One-time code'])
    expect(offered()).toStrictEqual(['Choose what is asked next', 'Public key', 'Kerberos (GSSAPI)', 'Host-based'])
    expect(screen.getByLabelText('Add a step to way 1')).toHaveValue('')

    expectOn(button('Move step 3 of way 1 earlier'))
    press('Move step 3 of way 1 earlier')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. One-time code', '3. Password'])

    press('Remove step 2 of way 1')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. Password'])
  })

  it('offer Kerberos and host-based logins, each once in a way', async () => {
    await add()

    addStep(1, 'GSSAPI_WITH_MIC')
    addStep(1, 'HOSTBASED')

    expect(steps(1)).toStrictEqual(['1. Public key', '2. Kerberos (GSSAPI)', '3. Host-based'])
    expect(
      [...screen.getByLabelText('Add a step to way 1').querySelectorAll('option')].map((option) => option.textContent)
    ).toStrictEqual(['Choose what is asked next', 'Public key', 'Password', 'One-time code'])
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
    expect(screen.getByRole('group', { name: 'Ways to log in' })).not.toHaveAttribute('data-invalid')
    press('Save new SSH user')
    expect(await sent(stub.calls, 'CreateSshUser')).toMatchObject({
      input: { logins: [{ methods: ['PUBLICKEY'] }, { methods: ['PASSWORD'] }] }
    })
  })
})

describe('adding an SSH user', () => {
  const CREATED = { data: { createSshUser: { id: 'usr-3' } } }

  it('sends the name, the ways and no secret that was not typed, closes, and reads the server again', async () => {
    const { stub } = await open({ SshServer: [sshServer(), withUsers([sshUser(3)])], CreateSshUser: CREATED })
    press('Add SSH user')
    expect(screen.getByRole('group', { name: 'New SSH user' })).toBeInTheDocument()
    expectSaveButton(button('Save new SSH user'), 'Save new SSH user')
    expectFormCross(button('Cancel SSH user form'), 'Cancel')
    expect(screen.queryByRole('button', { name: /^(Remove|Keep) (password|one-time)/ })).not.toBeInTheDocument()

    fill('Username', ' ada ')
    press('Save new SSH user')

    // No way has an id, and no secret is named.
    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: { idServer: 'srv-1', username: 'ada', shell: null, notes: null, logins: [{ methods: ['PUBLICKEY'], notes: null }] }
    })
    expect(await screen.findByRole('article', { name: 'SSH user user-3' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('sends what was typed with the way it was typed in', async () => {
    const { stub } = await open({ SshServer: sshServer(), CreateSshUser: CREATED })
    press('Add SSH user')
    press('Add way to log in')
    addStep(2, 'PASSWORD')

    fill('Username', 'ada')
    typeWay(1, { otp: OTP, notes: ' n ' })
    typeWay(2, { password: ` ${PASSWORD} ` })
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: {
        idServer: 'srv-1',
        username: 'ada',
        shell: null,
        notes: null,
        logins: [
          { methods: ['PUBLICKEY'], notes: 'n', otp: OTP },
          { methods: ['PASSWORD'], notes: null, password: ` ${PASSWORD} ` }
        ]
      }
    })
  })

  it('starts the next new user with one blank way again', async () => {
    await open({ SshServer: sshServer() })
    press('Add SSH user')
    press('Add way to log in')
    typeWay(1, { password: PASSWORD, notes: 'n' })

    press('Cancel SSH user form')
    press('Add SSH user')

    expect(screen.queryByRole('group', { name: 'Way 2' })).not.toBeInTheDocument()
    expect(steps(1)).toStrictEqual(['1. Public key'])
    expect(field('Password of way 1')).toHaveValue('')
    expect(field('Notes of way 1')).toHaveValue('')
  })

  it.each([
    ['BAD_USER_INPUT', SSH_USER_REFUSED],
    ['CONFLICT', SSH_USER_NAME_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SSH_USER_SAVE_UNAVAILABLE]
  ])('keeps the form, empties the secrets of every way and says its own sentence for %s', async (code, sentence) => {
    const { stub } = await open({
      SshServer: sshServer(),
      CreateSshUser: refusedWithCode(code, 'a message of the service')
    })
    press('Add SSH user')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    press('Add way to log in')
    addStep(2, 'PASSWORD')

    fill('Username', 'ada')
    typeWay(1, { password: PASSWORD, otp: OTP, notes: 'First.' })
    typeWay(2, { password: PASSWORD, otp: OTP, notes: 'Second.' })
    press('Save new SSH user')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(field('Username')).toHaveValue('ada')
    for (const number of ['1', '2']) {
      expect(field(`Password of way ${number}`)).toHaveValue('')
      expect(field(`One-time code secret of way ${number}`)).toHaveValue('')
    }
    expect(field('Notes of way 1')).toHaveValue('First.')
    expect(field('Notes of way 2')).toHaveValue('Second.')
    expect(steps(2)).toStrictEqual(['1. Password'])
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()

    press('Save new SSH user')

    await waitFor(() => {
      expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(2)
    })
    expect(callsOf(stub.calls, 'CreateSshUser')[1]?.variables).toStrictEqual({
      input: {
        idServer: 'srv-1',
        username: 'ada',
        shell: null,
        notes: null,
        logins: [
          { methods: ['PUBLICKEY'], notes: 'First.' },
          { methods: ['PASSWORD'], notes: 'Second.' }
        ]
      }
    })
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Add SSH user')

    press('Cancel SSH user form')

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateSshUser')).toHaveLength(0)
  })
})

describe('the account of an SSH user', () => {
  const ACCOUNT = sshUser(1, { shell: '/bin/bash', notes: 'Deploys the sites.', passwordSecretId: 'sec-9' })

  it('is on the card: the stored password masked, the shell and the notes', async () => {
    await open({ SshServer: withUsers([ACCOUNT, sshUser(2)]) })

    expect(card('user-1').getByRole('group', { name: 'Password of user-1' })).toBeInTheDocument()
    expect(card('user-1').getByText('/bin/bash')).toBeInTheDocument()
    expect(card('user-1').getByText('Deploys the sites.')).toBeInTheDocument()
    expect(card('user-2').queryByRole('group', { name: 'Password of user-2' })).not.toBeInTheDocument()
    expect(card('user-2').queryByText('Shell')).not.toBeInTheDocument()
  })

  it('is optional in a new user, and sent as typed', async () => {
    const { stub } = await open({ SshServer: sshServer(), CreateSshUser: { data: { createSshUser: { id: 'usr-3' } } } })
    press('Add SSH user')
    expect(field('Password')).toHaveAccessibleDescription(
      "Optional: the account's own password. It is stored encrypted and can be revealed later."
    )
    expect(field('Shell')).toHaveAttribute('placeholder', '/bin/bash, /bin/sh')
    expect(queryButton('Remove account password')).not.toBeInTheDocument()

    fill('Username', 'ada')
    fill('Password', PASSWORD)
    fill('Shell', ' /bin/sh ')
    fill('Notes', 'Deploys the sites.')
    press('Save new SSH user')

    expect(await sent(stub.calls, 'CreateSshUser')).toStrictEqual({
      input: {
        idServer: 'srv-1',
        username: 'ada',
        shell: '/bin/sh',
        notes: 'Deploys the sites.',
        password: PASSWORD,
        logins: [{ methods: ['PUBLICKEY'], notes: null }]
      }
    })
  })

  it('is edited with the password left empty to keep it, or removed, which can be taken back', async () => {
    const { stub } = await open({ SshServer: withUsers([ACCOUNT]), UpdateSshUser: { data: { updateSshUser: { id: 'usr-1' } } } })
    press('Edit SSH user user-1')
    expect(field('Password')).toHaveValue('')
    expect(field('Password')).toHaveAccessibleDescription(
      'A password is stored. Leave this empty to keep it, or type a new one.'
    )
    expect(field('Shell')).toHaveValue('/bin/bash')
    expect(field('Notes')).toHaveValue('Deploys the sites.')

    press('Remove account password')
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    press('Keep account password')
    press('Remove account password')
    fill('Shell', '')
    fill('Notes', '')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: {
        username: 'user-1',
        shell: null,
        notes: null,
        password: null,
        logins: [{ id: 'way-1', methods: ['PUBLICKEY'], notes: null }]
      }
    })
  })

  it('empties the typed password after a refusal', async () => {
    await open({ SshServer: sshServer(), CreateSshUser: refusedWithCode('INTERNAL', 'x') })
    press('Add SSH user')
    fill('Username', 'ada')
    fill('Password', PASSWORD)

    press('Save new SSH user')

    await findErrorToast(SSH_USER_SAVE_UNAVAILABLE)
    expect(field('Password')).toHaveValue('')
    expect(field('Username')).toHaveValue('ada')
  })
})

describe('editing an SSH user', () => {
  const UPDATED = { data: { updateSshUser: { id: 'usr-1' } } }
  const FIRST = { id: 'way-1', methods: ['PUBLICKEY'], notes: 'First.' }
  const SECOND = { id: 'way-2', methods: ['PASSWORD'], notes: 'Second.' }

  const edit = async (replies: GraphQLReplies = {}) => {
    const opened = await open({ SshServer: withUsers([STORED]), UpdateSshUser: UPDATED, ...replies })
    press('Edit SSH user user-1')

    return opened
  }

  it('holds what is saved and no secret, one form at a time', async () => {
    await open()

    press('Edit SSH user user-1')

    expect(field('Username')).toHaveValue('user-1')
    expect(steps(1)).toStrictEqual(['1. Public key', '2. One-time code'])
    expect(steps(2)).toStrictEqual(['1. Password'])
    expect(screen.queryByRole('group', { name: 'Way 3' })).not.toBeInTheDocument()
    expect(field('Notes of way 1')).toHaveValue('Break glass.')
    expect(field('Notes of way 2')).toHaveValue('')
    for (const number of ['1', '2']) {
      expect(field(`Password of way ${number}`)).toHaveValue('')
      expect(field(`One-time code secret of way ${number}`)).toHaveValue('')
    }
    // What each way stores, and only that, is said and can be removed.
    expect(field('One-time code secret of way 1')).toHaveAccessibleDescription(
      'A secret is stored. Leave this empty to keep it, or type a new one.'
    )
    expect(field('Password of way 1')).toHaveAccessibleDescription('Optional. It is stored encrypted and can be revealed later.')
    expect(field('Password of way 2')).toHaveAccessibleDescription(
      'A password is stored. Leave this empty to keep it, or type a new one.'
    )
    expect(field('One-time code secret of way 2')).toHaveAccessibleDescription(
      'Optional: the seed or the recovery codes behind the one-time code.'
    )
    expect(
      screen
        .getAllByRole('button', { name: /^Remove (password|one-time code secret) of way/ })
        .map((remove) => remove.getAttribute('aria-label'))
    ).toStrictEqual(['Remove one-time code secret of way 1', 'Remove password of way 2'])
    expect(card('user-1').queryByRole('list', { name: 'Ways user-1 logs in' })).not.toBeInTheDocument()
    // The keys stay under the form.
    expect(card('user-1').getByRole('region', { name: 'Keys of user-1' })).toBeInTheDocument()

    press('Edit SSH user user-2')

    expect(field('Username')).toHaveValue('user-2')
    expect(card('user-1').getByRole('group', { name: 'Password of user-1 (way 2)' })).toBeInTheDocument()
    press('Add SSH user')
    expect(card('user-2').queryByLabelText('Username')).not.toBeInTheDocument()
    expect(field('Username')).toHaveValue('')
  })

  it('sends each way with its id and no secret that was left alone, closes, and reads the server again', async () => {
    const { stub } = await edit({ SshServer: [withUsers([STORED]), withUsers([sshUser(1, { username: 'renamed' })])] })
    expectSaveButton(button('Save SSH user'), 'Save SSH user')

    fill('Username', 'renamed')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: { username: 'renamed', shell: null, notes: null, logins: [FIRST, SECOND] }
    })
    expect(await screen.findByRole('article', { name: 'SSH user renamed' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('sends a secret typed with its way, and an emptied note as none', async () => {
    const { stub } = await edit()

    typeWay(1, { otp: OTP, notes: '  ' })
    typeWay(2, { password: PASSWORD })
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: {
        username: 'user-1',
        shell: null,
        notes: null,
        logins: [
          { ...FIRST, notes: null, otp: OTP },
          { ...SECOND, password: PASSWORD }
        ]
      }
    })
  })

  it('leaves a removed way out, keeps the id of a way whose steps changed, and sends a new way with none', async () => {
    const { stub } = await edit()

    press('Remove way 1')
    addStep(1, 'KEYBOARD_INTERACTIVE')
    press('Add way to log in')
    addStep(2, 'PUBLICKEY')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: {
        username: 'user-1',
        shell: null,
        notes: null,
        logins: [
          { ...SECOND, methods: ['PASSWORD', 'KEYBOARD_INTERACTIVE'] },
          { methods: ['PUBLICKEY'], notes: null }
        ]
      }
    })
  })

  it.each(['password', 'one-time code secret'])(
    'removes the stored %s of one way, taken back before the save if wished',
    async (noun) => {
      await edit()
      const label = `${noun.charAt(0).toUpperCase()}${noun.slice(1)} of way 2`
      const remove = button(`Remove ${noun} of way 2`)
      expectIconButton(remove, `Remove ${noun} of way 2`, IconTrash)
      expectOnLineOf(remove, field(label))

      press(`Remove ${noun} of way 2`)

      expect(screen.queryByLabelText(label)).not.toBeInTheDocument()
      expect(way(2).getByRole('status')).toHaveTextContent(`The ${noun} of way 2 will be removed when you save.`)
      expect(way(1).queryByRole('status')).not.toBeInTheDocument()
      expectIconButton(button(`Keep ${noun} of way 2`), `Keep ${noun} of way 2`, IconUndo)

      press(`Keep ${noun} of way 2`)

      expect(field(label)).toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    }
  )

  it('sends null for each secret removed, in its way alone, even over a text typed before', async () => {
    const { stub } = await edit()
    typeWay(1, { otp: 'typed and then removed' })
    typeWay(2, { password: 'typed and then removed', otp: 'typed, removed and kept' })

    press('Remove one-time code secret of way 1')
    press('Remove password of way 2')
    press('Remove one-time code secret of way 2')
    press('Keep one-time code secret of way 2')
    press('Save SSH user')

    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: {
        username: 'user-1',
        shell: null,
        notes: null,
        logins: [
          { ...FIRST, otp: null },
          { ...SECOND, password: null, otp: 'typed, removed and kept' }
        ]
      }
    })
  })

  it('keeps a removal with its way when another way is removed', async () => {
    const { stub } = await edit()
    press('Remove password of way 2')

    press('Remove way 1')

    expect(way(1).getByRole('status')).toHaveTextContent('The password of way 1 will be removed when you save.')
    press('Save SSH user')
    expect(await sent(stub.calls, 'UpdateSshUser')).toStrictEqual({
      id: 'usr-1',
      input: { username: 'user-1', shell: null, notes: null, logins: [{ ...SECOND, password: null }] }
    })
  })

  it('empties what was typed after a refusal, and keeps what is to be removed', async () => {
    const { stub } = await edit({ UpdateSshUser: refusedWithCode('INTERNAL', 'x') })
    typeWay(1, { password: PASSWORD, otp: OTP })
    press('Remove password of way 2')
    press('Save SSH user')

    expect(await screen.findByRole('alert')).toHaveTextContent(SSH_USER_SAVE_UNAVAILABLE)
    expect(field('Password of way 1')).toHaveValue('')
    expect(field('One-time code secret of way 1')).toHaveValue('')
    expect(way(2).getByRole('status')).toBeInTheDocument()
    expect(field('Notes of way 1')).toHaveValue('First.')

    press('Save SSH user')

    await waitFor(() => {
      expect(callsOf(stub.calls, 'UpdateSshUser')).toHaveLength(2)
    })
    expect(callsOf(stub.calls, 'UpdateSshUser')[1]?.variables).toStrictEqual({
      id: 'usr-1',
      input: { username: 'user-1', shell: null, notes: null, logins: [FIRST, { ...SECOND, password: null }] }
    })
  })

  it.each([
    ['BAD_USER_INPUT', SSH_USER_REFUSED],
    ['CONFLICT', SSH_USER_NAME_TAKEN],
    ['NOT_FOUND', SSH_USER_GONE],
    ['INTERNAL', SSH_USER_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s', async (code, sentence) => {
    await edit({ UpdateSshUser: refusedWithCode(code, 'x') })

    press('Save SSH user')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
  })

  it('closes on Cancel without sending anything, and shows what is saved when opened again', async () => {
    const { stub } = await edit()
    typeWay(1, { notes: 'changed' })
    press('Remove way 2')

    press('Cancel SSH user form')

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'UpdateSshUser')).toHaveLength(0)
    press('Edit SSH user user-1')
    expect(field('Notes of way 1')).toHaveValue('First.')
    expect(field('Notes of way 2')).toHaveValue('Second.')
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

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
  })

  it('drops the sentence of a refusal when a form is opened, and when the next delete works', async () => {
    const { dialog } = await ask({
      DeleteSshUser: [refusedWithCode('CONFLICT', 'x'), refusedWithCode('CONFLICT', 'x'), { data: { deleteSshUser: true } }]
    })
    confirm(dialog)
    await screen.findByRole('alert')

    press('Add SSH user')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await askAgain()
    await screen.findByRole('alert')
    await askAgain()

    await findToast('Deleted the user user-1.')
    // The next read still answers the user: the sentence goes because the delete worked, not because the card did.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('a form opened while another is being saved', () => {
  it('stays, with what was typed in it, when the save ends', async () => {
    const saving = held()
    const { stub } = await open({ UpdateSshUser: { data: { updateSshUser: { id: 'usr-1' } }, gate: saving.gate } })
    press('Edit SSH user user-1')
    press('Save SSH user')
    await waitFor(() => {
      expect(callsOf(stub.calls, 'UpdateSshUser')).toHaveLength(1)
    })
    press('Add SSH user')
    fill('Username', 'half typed')

    saving.release()

    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshServer')).toHaveLength(2)
    })
    expect(screen.getByLabelText('Username')).toHaveValue('half typed')
    expect(screen.queryByRole('button', { name: 'Save SSH user' })).not.toBeInTheDocument()
  })
})
