import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SERVER_GONE } from '@/servers/messages'
import {
  SYSTEM_USER_DELETE_UNAVAILABLE,
  SYSTEM_USER_GONE,
  SYSTEM_USER_NAME_TAKEN,
  SYSTEM_USER_REFUSED,
  SYSTEM_USER_SAVE_UNAVAILABLE
} from '@/systemUsers/messages'

import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { sshServer } from '../helpers/ssh'
import { findErrorToast, findToast } from '../helpers/toasts'

const PASSWORD = 'an-obviously-made-up-system-password'

const systemUser = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `sys-${String(number)}`,
  username: `account-${String(number)}`,
  shell: null,
  notes: null,
  passwordSecretId: null,
  ...overrides
})

const FULL = systemUser(1, { shell: '/bin/bash', notes: 'Deploys the sites.', passwordSecretId: 'sec-9' })

const withUsers = (systemUsers: readonly unknown[]) => sshServer({ systemUsers })

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshServer: withUsers([FULL, systemUser(2)]), ...replies })
  const rendered = await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'System users' })

  return { stub, ...rendered }
}

const table = () => screen.getByRole('table', { name: 'System users' })
const line = (name: string) => within(within(table()).getByRole('row', { name: new RegExp(`^${name} `) }))
const names = () =>
  within(table())
    .getAllByRole('rowheader')
    .map((cell) => cell.textContent)
const field = (label: string) => screen.getByLabelText(label)
const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)
const sent = async (calls: readonly GraphQLCall[], name: string) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(1)
  })

  return callsOf(calls, name)[0]?.variables
}

describe('the system users of a server', () => {
  it('says there are none yet', async () => {
    await open({ SshServer: withUsers([]) })

    expect(screen.getByText('No system users yet.')).toBeInTheDocument()
  })

  it('shows a line each: the stored password masked, the shell and the notes, and a dash for what is not recorded', async () => {
    await open()

    expect(screen.queryByText('No system users yet.')).not.toBeInTheDocument()
    expect(names()).toStrictEqual(['account-1', 'account-2'])
    expect(line('account-1').getByRole('button', { name: 'Show password of account-1' })).not.toHaveAttribute('aria-disabled')
    expect(line('account-1').getByText('/bin/bash')).toBeInTheDocument()
    expect(line('account-1').getByText('Deploys the sites.')).toBeInTheDocument()
    expect(line('account-2').getByRole('button', { name: 'Show password of account-2' })).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    expect(line('account-2').getAllByText('—')).toHaveLength(2)
  })

  it('has no notes column when no user has notes', async () => {
    await open({ SshServer: withUsers([systemUser(2)]) })

    expect(screen.queryByLabelText('Filter Notes')).not.toBeInTheDocument()
  })

  it('sorts by a column', async () => {
    await open()
    const header = within(table()).getByRole('button', { name: /^User/ })

    fireEvent.click(header)
    fireEvent.click(header)

    expect(names()).toStrictEqual(['account-2', 'account-1'])
  })

  it.each([
    ['User', 'T-2', 'account-2'],
    ['Shell', 'bash', 'account-1'],
    ['Notes', 'deploys', 'account-1'],
    ['Password', 'Set', 'account-1'],
    ['Password', 'Not set', 'account-2']
  ])('filters by %s', async (column, typed, name) => {
    await open()

    fill(`Filter ${column}`, typed)

    expect(names()).toStrictEqual([name])
  })
})

describe('adding a system user', () => {
  const CREATED = { data: { createSystemUser: { id: 'sys-3' } } }

  it('takes a name alone, closes and reads the server again', async () => {
    const { stub } = await open({ SshServer: [withUsers([]), withUsers([systemUser(3)])], CreateSystemUser: CREATED })
    press('Add system user')
    expect(screen.getByRole('group', { name: 'New system user' })).toBeInTheDocument()
    expect(field('Username')).toHaveValue('')
    expect(field('Shell')).toHaveAttribute('placeholder', '/bin/bash, /bin/sh')
    expect(field('Password')).toHaveAccessibleDescription('Optional. It is stored encrypted and can be revealed later.')
    expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()

    fill('Username', ' www-data ')
    press('Save new system user')

    expect(await sent(stub.calls, 'CreateSystemUser')).toStrictEqual({
      input: { idServer: 'srv-1', username: 'www-data', shell: null, notes: null }
    })
    expect(await screen.findByRole('rowheader', { name: 'account-3' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('sends the password as typed, and the shell and the notes trimmed', async () => {
    const { stub } = await open({ CreateSystemUser: CREATED })
    press('Add system user')

    fill('Username', 'ada')
    fill('Password', PASSWORD)
    fill('Shell', ' /bin/sh ')
    fill('Notes', ' Runs the backups. ')
    press('Save new system user')

    expect(await sent(stub.calls, 'CreateSystemUser')).toStrictEqual({
      input: { idServer: 'srv-1', username: 'ada', shell: '/bin/sh', notes: 'Runs the backups.', password: PASSWORD }
    })
  })

  it('says what is wrong with a name and sends nothing', async () => {
    const { stub } = await open()
    press('Add system user')

    fill('Username', 'a b')
    press('Save new system user')

    await waitFor(() => {
      expect(field('Username')).toHaveAttribute('aria-invalid', 'true')
    })
    expect(callsOf(stub.calls, 'CreateSystemUser')).toHaveLength(0)
  })

  it.each([
    ['BAD_USER_INPUT', SYSTEM_USER_REFUSED],
    ['CONFLICT', SYSTEM_USER_NAME_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SYSTEM_USER_SAVE_UNAVAILABLE]
  ])('keeps the form, empties the password and says its own sentence for %s', async (code, sentence) => {
    await open({ CreateSystemUser: refusedWithCode(code, 'a message of the service') })
    press('Add system user')
    fill('Username', 'ada')
    fill('Password', PASSWORD)

    press('Save new system user')

    await findErrorToast(sentence)
    expect(field('Password')).toHaveValue('')
    expect(field('Username')).toHaveValue('ada')
    expect(field('Username')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Add system user')

    press('Cancel system user form')

    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateSystemUser')).toHaveLength(0)
  })
})

describe('editing a system user', () => {
  const UPDATED = { data: { updateSystemUser: { id: 'sys-1' } } }

  it('holds what is saved and no password, and sends none when it is left empty', async () => {
    const { stub } = await open({ UpdateSystemUser: UPDATED })
    press('Edit system user account-1')
    expect(field('Username')).toHaveValue('account-1')
    expect(field('Password')).toHaveValue('')
    expect(field('Password')).toHaveAccessibleDescription(
      'A password is stored. Leave this empty to keep it, or type a new one.'
    )
    expect(field('Shell')).toHaveValue('/bin/bash')
    expect(field('Notes')).toHaveValue('Deploys the sites.')

    press('Save system user')

    expect(await sent(stub.calls, 'UpdateSystemUser')).toStrictEqual({
      id: 'sys-1',
      input: { username: 'account-1', shell: '/bin/bash', notes: 'Deploys the sites.' }
    })
    await waitFor(() => {
      expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
    })
  })

  it('removes the password, which can be taken back, and clears the shell and the notes', async () => {
    const { stub } = await open({ UpdateSystemUser: UPDATED })
    press('Edit system user account-1')

    press('Remove password')
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    press('Keep password')
    press('Remove password')
    fill('Shell', '')
    fill('Notes', '')
    press('Save system user')

    expect(await sent(stub.calls, 'UpdateSystemUser')).toStrictEqual({
      id: 'sys-1',
      input: { username: 'account-1', shell: null, notes: null, password: null }
    })
  })

  it('offers no removal where no password is stored', async () => {
    await open()

    press('Edit system user account-2')

    expect(field('Password')).toHaveAccessibleDescription('Optional. It is stored encrypted and can be revealed later.')
    expect(screen.queryByRole('button', { name: 'Remove password' })).not.toBeInTheDocument()
    press('Cancel system user form')
    expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
  })

  it('says the user is gone when the service does', async () => {
    await open({ UpdateSystemUser: refusedWithCode('NOT_FOUND', 'x') })
    press('Edit system user account-1')

    press('Save system user')

    await findErrorToast(SYSTEM_USER_GONE)
  })

  it('says why a save did not work otherwise', async () => {
    await open({ UpdateSystemUser: refusedWithCode('INTERNAL', 'x') })
    press('Edit system user account-1')

    press('Save system user')

    await findErrorToast(SYSTEM_USER_SAVE_UNAVAILABLE)
  })
})

describe('deleting a system user', () => {
  const ask = async (replies: GraphQLReplies = {}) => {
    const opened = await open(replies)
    press('Delete system user account-1')

    return { ...opened, dialog: await screen.findByRole('alertdialog') }
  }
  const confirm = (dialog: HTMLElement) => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete system user' }))
  }

  it('asks first, and says what goes', async () => {
    const { stub, dialog } = await ask()

    expect(within(dialog).getByRole('heading')).toHaveTextContent('Delete this system user?')
    expect(dialog).toHaveTextContent('account-1 and its stored password will be deleted. This cannot be undone.')
    expectDeleteAnswers(dialog, 'Delete system user')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
    expect(callsOf(stub.calls, 'DeleteSystemUser')).toHaveLength(0)
  })

  it('deletes, says it, and reads the server again', async () => {
    const { stub, dialog } = await ask({
      DeleteSystemUser: { data: { deleteSystemUser: true } },
      SshServer: [withUsers([FULL]), withUsers([])]
    })

    confirm(dialog)

    await findToast('Deleted the system user account-1.')
    expect(await screen.findByText('No system users yet.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'DeleteSystemUser')[0]?.variables).toStrictEqual({ id: 'sys-1' })
  })

  it('takes the refusal away once a delete goes through', async () => {
    const { dialog } = await ask({
      DeleteSystemUser: [refusedWithCode('INTERNAL', 'a message of the service'), { data: { deleteSystemUser: true } }]
    })
    confirm(dialog)
    expect(await screen.findByRole('alert')).toHaveTextContent(SYSTEM_USER_DELETE_UNAVAILABLE)

    press('Delete system user account-1')
    confirm(await screen.findByRole('alertdialog'))

    await findToast('Deleted the system user account-1.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['NOT_FOUND', SYSTEM_USER_GONE],
    ['INTERNAL', SYSTEM_USER_DELETE_UNAVAILABLE]
  ])('says its own sentence for %s', async (code, sentence) => {
    const { stub, dialog } = await ask({ DeleteSystemUser: refusedWithCode(code, 'a message of the service') })

    confirm(dialog)

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
  })
})
