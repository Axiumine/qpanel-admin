import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { COPY_UNAVAILABLE, nothingCopied, REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { IconCopy, IconEye, IconEyeOff, IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  SSH_KEY_DELETE_UNAVAILABLE,
  SSH_KEY_GONE,
  SSH_KEY_LABEL_TAKEN,
  SSH_KEY_REFUSED,
  SSH_KEY_SAVE_UNAVAILABLE,
  SSH_SECRET_GONE,
  SSH_USER_GONE
} from '@/ssh/messages'

import { stubClipboard } from '../helpers/clipboard'
import { expectOnLineOf, fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { held, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import {
  expectDeleteAnswers,
  expectFormCross,
  expectIconButton,
  expectOff,
  expectPasswordToggle,
  expectSaveButton
} from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { sshKey, sshServer, sshUser } from '../helpers/ssh'
import { findErrorToast, findToast } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const PRIVATE_KEY = '-----BEGIN MADE UP-----\nnot a key at all\n-----END MADE UP-----\n'
const PASSPHRASE = 'an-obviously-made-up-passphrase'
const PUBLIC_KEY = 'sk-ssh-ed25519@openssh.com AAAAmadeup'
const CERTIFICATE = 'ssh-ed25519-cert-v01@openssh.com AAAAmadeup'

const SECURITY = sshKey(1, {
  kind: 'SECURITY_KEY',
  label: 'yubikey',
  publicKey: PUBLIC_KEY,
  location: '~/.ssh/id_sk',
  privateKeySecretId: 'sec-1',
  passphraseSecretId: 'sec-2',
  pinSecretId: 'sec-3'
})
const CERTIFIED = sshKey(2, { kind: 'CERTIFICATE', label: 'issued', certificate: CERTIFICATE })

const withKeys = (keys: readonly unknown[]) => sshServer({ sshUsers: [sshUser(1, { keys })] })

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshServer: withKeys([CERTIFIED, SECURITY]), ...replies })
  const rendered = await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'Keys of user-1' })

  return { stub, ...rendered }
}

const section = () => within(screen.getByRole('region', { name: 'Keys of user-1' }))
const key = (label: string) => within(screen.getByRole('group', { name: `Key ${label}` }))
const button = (name: string) => screen.getByRole('button', { name })
const secret = (name: string) => screen.getByRole('group', { name })
const choose = (kind: string) => {
  fireEvent.change(screen.getByLabelText('Kind'), { target: { value: kind } })
}

const sent = async (calls: readonly GraphQLCall[], name: string) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(1)
  })

  return callsOf(calls, name)[0]?.variables
}

describe('the keys of an SSH user', () => {
  it('says there are none', async () => {
    await open({ SshServer: withKeys([]) })

    expect(section().getByText('No keys.')).toBeInTheDocument()
    expectIconButton(button('Add key to user-1'), 'Add key', IconPlus)
    expect(section().queryByRole('group')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows each with its kind, its public texts, where its file is and its stored secrets', async () => {
    await open()

    expect(section().queryByText('No keys.')).not.toBeInTheDocument()
    expect(key('yubikey').getByText('Security key (passkey)')).toBeInTheDocument()
    expect(key('yubikey').getByText('~/.ssh/id_sk')).toBeInTheDocument()
    expect(key('yubikey').getByText(PUBLIC_KEY)).toBeInTheDocument()
    expect(key('yubikey').queryByText('Certificate')).not.toBeInTheDocument()
    for (const name of ['Private key of yubikey of user-1', 'Passphrase of yubikey of user-1', 'PIN of yubikey of user-1']) {
      expect(secret(name)).toHaveTextContent('********')
    }
    expect(key('issued').getByText(CERTIFICATE)).toBeInTheDocument()
    expect(key('issued').queryByText('File')).not.toBeInTheDocument()
    expect(key('issued').queryByText('Public key')).not.toBeInTheDocument()
    expect(key('issued').queryByRole('group')).not.toBeInTheDocument()
    expectIconButton(button('Edit key yubikey of user-1'), 'Edit key', IconPen)
    expectIconButton(button('Delete key yubikey of user-1'), 'Delete key', IconTrash)
  })

  it('copies the public texts as they are', async () => {
    const clipboard = stubClipboard()
    await open()

    press('Copy public key of yubikey of user-1')
    await findToast('Copied.')
    press('Copy certificate of issued of user-1')

    await waitFor(() => {
      expect(clipboard.written).toEqual([PUBLIC_KEY, CERTIFICATE])
    })
  })
})

describe('a stored secret of a key', () => {
  const line = () => secret('Private key of yubikey of user-1')

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is revealed with its lines, hidden again, and hidden after 30 seconds', async () => {
    const { stub } = await open({ RevealSecret: { data: { revealSecret: PRIVATE_KEY } } })
    expectIconButton(button('Show private key of yubikey of user-1'), 'Show private key', IconEye, 'bare')
    expectIconButton(button('Copy private key of yubikey of user-1'), 'Copy private key', IconCopy, 'bare')
    expect(line()).not.toHaveAttribute('aria-describedby')
    expect(line().querySelector('span[translate="no"]')).not.toHaveAttribute('title')

    press('Show private key of yubikey of user-1')

    await waitFor(() => {
      expect(line().querySelector('span[translate="no"]')?.textContent).toBe(PRIVATE_KEY)
    })
    expect(line().querySelector('span[translate="no"]')).toHaveClass('whitespace-pre-wrap')
    expect(line()).toHaveAccessibleDescription('Hidden again after 30 seconds.')
    expect(line().querySelector('span[translate="no"]')).toHaveAttribute('title', 'Hidden again after 30 seconds.')
    expect(screen.getByText('Hidden again after 30 seconds.')).toHaveClass('sr-only')
    expect(callsOf(stub.calls, 'RevealSecret')[0]?.variables).toStrictEqual({ id: 'sec-1' })
    expectIconButton(button('Hide private key of yubikey of user-1'), 'Hide private key', IconEyeOff, 'bare')

    press('Hide private key of yubikey of user-1')
    expect(line()).toHaveTextContent('********')
    expect(screen.queryByText('Hidden again after 30 seconds.')).not.toBeInTheDocument()

    press('Show private key of yubikey of user-1')
    await waitFor(() => {
      expect(line()).toHaveTextContent('not a key at all')
    })
    // The hide timer starts in an effect: let React run it before the clock moves.
    await act(async () => {
      await Promise.resolve()
    })
    // The clock also moves with real time, so each check keeps a margin of ten seconds.
    act(() => {
      vi.advanceTimersByTime(REVEAL_VISIBLE_MS - 10_000)
    })
    expect(line()).toHaveTextContent('not a key at all')
    act(() => {
      vi.advanceTimersByTime(REVEAL_VISIBLE_MS)
    })
    expect(line()).toHaveTextContent('********')
  })

  it('is copied without being shown', async () => {
    const clipboard = stubClipboard()
    await open({ RevealSecret: { data: { revealSecret: PASSPHRASE } } })

    press('Copy passphrase of yubikey of user-1')

    await findToast('Passphrase copied.')
    expect(clipboard.written).toEqual([PASSPHRASE])
    expect(secret('Passphrase of yubikey of user-1')).toHaveTextContent('********')
    expect(screen.queryByText(PASSPHRASE)).not.toBeInTheDocument()
  })

  it('is copied as shown, with no second reveal', async () => {
    const clipboard = stubClipboard()
    const { stub } = await open({ RevealSecret: { data: { revealSecret: PASSPHRASE } } })
    press('Show passphrase of yubikey of user-1')
    await screen.findByText(PASSPHRASE)

    press('Copy passphrase of yubikey of user-1')

    await findToast('Passphrase copied.')
    expect(clipboard.writeText).toHaveBeenCalledExactlyOnceWith(PASSPHRASE)
    expect(callsOf(stub.calls, 'RevealSecret')).toHaveLength(1)
  })

  it.each([
    ['NOT_FOUND', SSH_SECRET_GONE],
    ['RATE_LIMITED', REVEAL_RATE_LIMITED]
  ])('says its own sentence when it cannot be revealed (%s), and copies nothing', async (code, sentence) => {
    const clipboard = stubClipboard()
    await open({ RevealSecret: refusedWithCode(code, 'a message of the service') })

    press('Show PIN of yubikey of user-1')
    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)

    press('Copy PIN of yubikey of user-1')
    // The toast of the refused reveal is still up beside it: an error stays until it is closed.
    await findErrorToast(nothingCopied(sentence))
    expect(clipboard.written).toEqual([])
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('cannot be asked for twice while one reveal is in flight', async () => {
    await open({ RevealSecret: { pending: true } })

    press('Show PIN of yubikey of user-1')

    await waitFor(() => {
      expectOff(button('Show PIN of yubikey of user-1'))
    })
  })

  it('says it could not copy in a browser with no clipboard', async () => {
    const { stub } = await open()

    press('Copy PIN of yubikey of user-1')

    await findToast(COPY_UNAVAILABLE, 'error')
    expect(callsOf(stub.calls, 'RevealSecret')).toHaveLength(0)
  })
})

describe('adding a key', () => {
  const CREATED = { data: { createSshKey: { id: 'key-9' } } }

  it('starts as a key file, with the fields of its kind', async () => {
    await open()

    press('Add key to user-1')
    expect(screen.getByLabelText('Label')).toHaveFocus()

    expect(screen.getByRole('group', { name: 'New key' })).toBeInTheDocument()
    expect(screen.getByLabelText('Kind')).toHaveValue('KEY')
    expect([...screen.getByLabelText('Kind').querySelectorAll('option')].map((option) => option.textContent)).toStrictEqual([
      'Key file',
      'Security key (passkey)',
      'Certificate'
    ])
    expect(screen.queryByLabelText('Certificate')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Private key')).toHaveAttribute('placeholder', 'Optional. Stored encrypted.')
    expect(screen.getByLabelText('Private key')).toHaveAttribute('translate', 'no')
    expect(screen.getByLabelText('Private key')).toHaveAttribute('spellcheck', 'false')
    expect(screen.getByLabelText('Public key')).toHaveAttribute('spellcheck', 'false')
    expectPasswordToggle(screen.getByLabelText('Passphrase'), 'passphrase')
    expect(screen.queryByRole('button', { name: 'Remove private key' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove passphrase' })).not.toBeInTheDocument()
    expectSaveButton(button('Save new key'), 'Save new key')
    expectFormCross(button('Cancel key form'), 'Cancel')

    choose('SECURITY_KEY')
    expectPasswordToggle(screen.getByLabelText('PIN'), 'PIN')
    expect(screen.queryByLabelText('Certificate')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove PIN' })).not.toBeInTheDocument()
    // The passphrase and the PIN: neither is stored.
    expect(screen.getAllByText('Optional.')).toHaveLength(2)
    expect(screen.queryByText('A PIN is stored. Leave this empty to keep it.')).not.toBeInTheDocument()

    choose('CERTIFICATE')
    expect(screen.getByLabelText('Certificate')).toHaveAttribute('spellcheck', 'false')
    expect(screen.queryByLabelText('PIN')).not.toBeInTheDocument()
  })

  it('sends the texts of a key file and the secrets typed, closes, and reads the server again', async () => {
    const { stub } = await open({ SshServer: [withKeys([]), withKeys([sshKey(9)])], CreateSshKey: CREATED })
    press('Add key to user-1')

    fill('Label', ' laptop ')
    fill('Public key', PUBLIC_KEY)
    fill('Key file location', '~/.ssh/a')
    fill('Private key', 'made up')
    fill('Passphrase', PASSPHRASE)
    press('Save new key')

    expect(await sent(stub.calls, 'CreateSshKey')).toStrictEqual({
      idSshUser: 'usr-1',
      input: {
        kind: 'KEY',
        label: 'laptop',
        publicKey: PUBLIC_KEY,
        location: '~/.ssh/a',
        privateKey: 'made up',
        passphrase: PASSPHRASE
      }
    })
    expect(await screen.findByRole('group', { name: 'Key laptop-9' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
  })

  it('sends a certificate only for a certified key, and a PIN only for a security key', async () => {
    const { stub } = await open({ CreateSshKey: CREATED })
    press('Add key to user-1')
    choose('SECURITY_KEY')
    fill('PIN', '0000')
    choose('CERTIFICATE')
    fill('Certificate', CERTIFICATE)
    fill('Label', 'c')
    press('Save new key')

    expect(await sent(stub.calls, 'CreateSshKey')).toMatchObject({
      input: { kind: 'CERTIFICATE', certificate: CERTIFICATE }
    })
    expect(callsOf(stub.calls, 'CreateSshKey')[0]?.variables['input']).not.toHaveProperty('pin')
  })

  it('sends the PIN of a security key and no certificate', async () => {
    const { stub } = await open({ CreateSshKey: CREATED })
    press('Add key to user-1')
    choose('CERTIFICATE')
    fill('Certificate', CERTIFICATE)
    choose('SECURITY_KEY')
    fill('PIN', '0000')
    fill('Label', 's')
    press('Save new key')

    expect(await sent(stub.calls, 'CreateSshKey')).toStrictEqual({
      idSshUser: 'usr-1',
      input: { kind: 'SECURITY_KEY', label: 's', publicKey: null, location: null, pin: '0000' }
    })
  })

  it('says what is wrong with each field, and sends nothing', async () => {
    const { stub } = await open()
    press('Add key to user-1')
    choose('CERTIFICATE')

    fill('Public key', 'x')
    fill('Certificate', 'x')
    fill('Key file location', '-x')
    fill('Private key', ' ')
    press('Save new key')

    await waitFor(() => {
      expect(screen.getAllByRole('alert')).toHaveLength(5)
    })
    expect(callsOf(stub.calls, 'CreateSshKey')).toHaveLength(0)
    for (const label of ['Label', 'Public key', 'Certificate', 'Key file location', 'Private key']) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    }
  })

  it.each([
    ['BAD_USER_INPUT', SSH_KEY_REFUSED],
    ['CONFLICT', SSH_KEY_LABEL_TAKEN],
    ['NOT_FOUND', SSH_USER_GONE],
    ['INTERNAL', SSH_KEY_SAVE_UNAVAILABLE]
  ])('keeps the form, empties the secrets and says its own sentence for %s', async (code, sentence) => {
    await open({ CreateSshKey: refusedWithCode(code, 'a message of the service') })
    press('Add key to user-1')
    choose('SECURITY_KEY')
    fill('Label', 'a')
    fill('Private key', 'made up')
    fill('Passphrase', PASSPHRASE)
    fill('PIN', '0000')

    press('Save new key')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.getByLabelText('Label')).toHaveValue('a')
    for (const label of ['Private key', 'Passphrase', 'PIN']) {
      expect(screen.getByLabelText(label)).toHaveValue('')
    }
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Add key to user-1')

    press('Cancel key form')

    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateSshKey')).toHaveLength(0)
  })
})

describe('editing a key', () => {
  const UPDATED = { data: { updateSshKey: { id: 'key-1' } } }

  it('holds what is saved and no secret, keeps the kind, one form at a time', async () => {
    await open()

    press('Edit key yubikey of user-1')

    expect(screen.queryByLabelText('Kind')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Label')).toHaveValue('yubikey')
    expect(screen.getByLabelText('Public key')).toHaveValue(PUBLIC_KEY)
    expect(screen.getByLabelText('Private key')).toHaveValue('')
    expect(screen.getByLabelText('Private key')).toHaveAttribute('placeholder', 'Stored. Leave empty to keep it.')
    expect(screen.getByText('A passphrase is stored. Leave this empty to keep it.')).toBeInTheDocument()
    expect(screen.getByText('A PIN is stored. Leave this empty to keep it.')).toBeInTheDocument()
    expect(key('yubikey').queryByRole('button', { name: 'Edit key yubikey of user-1' })).not.toBeInTheDocument()

    press('Edit key issued of user-1')

    expect(screen.getByLabelText('Label')).toHaveValue('issued')
    expect(screen.getByLabelText('Certificate')).toHaveValue(CERTIFICATE)
    expect(screen.getByLabelText('Private key')).toHaveAttribute('placeholder', 'Optional. Stored encrypted.')
    expect(screen.getAllByText('Optional.')).toHaveLength(1)
    press('Add key to user-1')
    expect(screen.getByLabelText('Label')).toHaveValue('')
  })

  it('sends no kind and no secret that was left alone, closes, and reads the server again', async () => {
    const { stub } = await open({
      UpdateSshKey: UPDATED,
      SshServer: [withKeys([SECURITY]), withKeys([sshKey(1, { label: 'renamed' })])]
    })
    press('Edit key yubikey of user-1')
    expectSaveButton(button('Save key'), 'Save key')

    fill('Label', 'renamed')
    press('Save key')

    expect(await sent(stub.calls, 'UpdateSshKey')).toStrictEqual({
      id: 'key-1',
      input: { label: 'renamed', publicKey: PUBLIC_KEY, location: '~/.ssh/id_sk' }
    })
    expect(await screen.findByRole('group', { name: 'Key renamed' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
  })

  it('removes each stored secret, taken back before the save if wished', async () => {
    const { stub } = await open({ UpdateSshKey: UPDATED })
    press('Edit key yubikey of user-1')
    for (const [remove, field] of [
      ['Remove private key', 'Private key'],
      ['Remove passphrase', 'Passphrase'],
      ['Remove PIN', 'PIN']
    ] as const) {
      expectOnLineOf(screen.getByRole('button', { name: remove }), screen.getByLabelText(field))
    }
    fill('Private key', 'typed and then removed')

    press('Remove private key')
    press('Remove passphrase')
    press('Keep passphrase')
    press('Remove PIN')
    press('Save key')

    expect(await sent(stub.calls, 'UpdateSshKey')).toStrictEqual({
      id: 'key-1',
      input: { label: 'yubikey', publicKey: PUBLIC_KEY, location: '~/.ssh/id_sk', privateKey: null, pin: null }
    })
  })

  it('removes a passphrase', async () => {
    const { stub } = await open({ UpdateSshKey: UPDATED })
    press('Edit key yubikey of user-1')

    press('Remove passphrase')
    press('Save key')

    expect(await sent(stub.calls, 'UpdateSshKey')).toMatchObject({ input: { passphrase: null } })
  })

  it.each([
    ['BAD_USER_INPUT', SSH_KEY_REFUSED],
    ['CONFLICT', SSH_KEY_LABEL_TAKEN],
    ['NOT_FOUND', SSH_KEY_GONE],
    ['INTERNAL', SSH_KEY_SAVE_UNAVAILABLE]
  ])('says its own sentence for %s', async (code, sentence) => {
    await open({ UpdateSshKey: refusedWithCode(code, 'x') })
    press('Edit key yubikey of user-1')

    press('Save key')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open()
    press('Edit key yubikey of user-1')

    press('Cancel key form')

    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'UpdateSshKey')).toHaveLength(0)
  })
})

describe('deleting a key', () => {
  const ask = async (replies: GraphQLReplies = {}) => {
    const opened = await open(replies)
    press('Delete key yubikey of user-1')

    return { ...opened, dialog: await screen.findByRole('alertdialog') }
  }
  const confirm = (dialog: HTMLElement) => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete key' }))
  }
  const askAgain = async () => {
    press('Delete key yubikey of user-1')
    confirm(await screen.findByRole('alertdialog'))
  }

  it('asks first, and says what goes', async () => {
    const { stub, dialog } = await ask()

    expect(within(dialog).getByRole('heading')).toHaveTextContent('Delete this key?')
    expect(dialog).toHaveTextContent('yubikey and its stored secrets will be deleted. This cannot be undone.')
    expectDeleteAnswers(dialog, 'Delete key')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
    expect(callsOf(stub.calls, 'DeleteSshKey')).toHaveLength(0)
  })

  it('deletes, says it, and reads the server again', async () => {
    const { stub, dialog } = await ask({
      DeleteSshKey: { data: { deleteSshKey: true } },
      SshServer: [withKeys([SECURITY]), withKeys([])]
    })

    confirm(dialog)

    await findToast('Deleted the key yubikey.')
    expect(await section().findByText('No keys.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'DeleteSshKey')[0]?.variables).toStrictEqual({ id: 'key-1' })
  })

  it.each([
    ['NOT_FOUND', SSH_KEY_GONE],
    ['INTERNAL', SSH_KEY_DELETE_UNAVAILABLE]
  ])('says its own sentence for %s', async (code, sentence) => {
    const { stub, dialog } = await ask({ DeleteSshKey: refusedWithCode(code, 'a message of the service') })

    confirm(dialog)

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
  })

  it('drops the sentence of a refusal when a form is opened, and when the next delete works', async () => {
    const { dialog } = await ask({
      DeleteSshKey: [refusedWithCode('NOT_FOUND', 'x'), refusedWithCode('NOT_FOUND', 'x'), { data: { deleteSshKey: true } }]
    })
    confirm(dialog)
    await screen.findByRole('alert')

    press('Edit key issued of user-1')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await askAgain()
    await screen.findByRole('alert')
    await askAgain()

    await findToast('Deleted the key yubikey.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('a form opened while another is being saved', () => {
  it('stays, with what was typed in it, when the save ends', async () => {
    const saving = held()
    const { stub } = await open({ UpdateSshKey: { data: { updateSshKey: { id: 'key-1' } }, gate: saving.gate } })
    press('Edit key yubikey of user-1')
    press('Save key')
    await waitFor(() => {
      expect(callsOf(stub.calls, 'UpdateSshKey')).toHaveLength(1)
    })
    press('Add key to user-1')
    fill('Label', 'half typed')

    saving.release()

    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshServer')).toHaveLength(2)
    })
    expect(screen.getByLabelText('Label')).toHaveValue('half typed')
    expect(screen.queryByRole('button', { name: 'Save key' })).not.toBeInTheDocument()
  })
})
