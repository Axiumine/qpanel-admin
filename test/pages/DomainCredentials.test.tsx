import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconChevronUp, IconKey, IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import {
  CREDENTIAL_DELETE_UNAVAILABLE,
  CREDENTIAL_GONE,
  CREDENTIAL_LABEL_TAKEN,
  CREDENTIAL_REFUSED,
  CREDENTIAL_SAVE_UNAVAILABLE,
  CREDENTIAL_SERVICE_GONE
} from '@/domains/credentialMessages'
import { CREDENTIAL_SECRET_MULTILINE, SECRET_MISSING } from '@/domains/credentialSchema'

import { stubClipboard } from '../helpers/clipboard'
import { credentialRow, domainReply, serviceRow, subdomainRow } from '../helpers/domains'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectFormCross, expectIconButton, expectPasswordToggle, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { findErrorToast, findToast } from '../helpers/toasts'

const SECRET = 'an obviously made-up secret'

const FULL = credentialRow(1, {
  kind: 'SFTP',
  label: 'upload',
  url: 'sftp://web1.example.test',
  username: 'deploy',
  notes: 'From the office only.'
})
const BARE = credentialRow(2)

const tree = (credentials: readonly unknown[]) => [
  subdomainRow(1, [serviceRow('sub-1', 1, { name: 'web', credentials }), serviceRow('sub-1', 2, { name: 'api' })])
]

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const sent = async (calls: readonly GraphQLCall[], name: string) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(1)
  })

  return callsOf(calls, name)[0]?.variables
}

const open = async (replies: GraphQLReplies = {}, credentials: readonly unknown[] = [FULL, BARE]) => {
  const stub = stubGraphQL({ Domain: domainReply({ subdomains: tree(credentials) }), ...replies })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })

  return { stub, ...rendered }
}

const button = (name: string) => screen.getByRole('button', { name })
const show = () => {
  press('Show credentials of web')
}
const section = () => within(screen.getByRole('region', { name: 'Credentials of web' }))
const credential = (label: string) => within(screen.getByRole('group', { name: `Credential ${label}` }))

describe('the credentials of a service', () => {
  it('open and close with the button of its line, one service at a time', async () => {
    await open()

    expect(screen.queryByRole('region', { name: 'Credentials of web' })).not.toBeInTheDocument()
    expect(button('Show credentials of web')).toHaveAttribute('aria-expanded', 'false')
    expectIconButton(button('Show credentials of web'), 'Show credentials', IconKey)

    show()

    expect(screen.getByRole('region', { name: 'Credentials of web' })).toBeInTheDocument()
    expect(button('Hide credentials of web')).toHaveAttribute('aria-expanded', 'true')
    expectIconButton(button('Hide credentials of web'), 'Hide credentials', IconChevronUp)

    press('Show credentials of api')
    expect(screen.queryByRole('region', { name: 'Credentials of web' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Credentials of api' })).getByText('No credentials.')).toBeInTheDocument()

    press('Hide credentials of api')
    expect(screen.queryByRole('region', { name: 'Credentials of api' })).not.toBeInTheDocument()
  })

  it('shows each with its kind, its address, its username, its note and its masked secret', async () => {
    await open()
    show()

    expect(credential('upload').getByText('SFTP')).toBeInTheDocument()
    expect(credential('upload').getByText('sftp://web1.example.test')).toBeInTheDocument()
    expect(credential('upload').getByText('deploy')).toBeInTheDocument()
    expect(credential('upload').getByText('From the office only.')).toBeInTheDocument()
    expect(credential('upload').getByRole('group', { name: 'Secret of upload of web' })).toHaveTextContent('********')
    expect(credential('panel-2').getByText('Control panel')).toBeInTheDocument()
    expect(credential('panel-2').queryByText('Address')).not.toBeInTheDocument()
    expect(credential('panel-2').queryByText('Username')).not.toBeInTheDocument()
    expect(section().queryByText('No credentials.')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'New credential' })).not.toBeInTheDocument()
    expectIconButton(button('Add credential to web'), 'Add credential', IconPlus)
    expectIconButton(button('Edit credential upload of web'), 'Edit credential', IconPen)
    expectIconButton(button('Delete credential upload of web'), 'Delete credential', IconTrash)
  })

  it('draws the open list', async () => {
    await open()
    show()

    expect(screen.getByRole('region', { name: 'Credentials of web' })).toMatchSnapshot()
  })

  it('copies the address and the username', async () => {
    const clipboard = stubClipboard()
    await open()
    show()

    press('Copy address of upload of web')
    await findToast('Copied.')
    press('Copy username of upload of web')

    await waitFor(() => {
      expect(clipboard.written).toEqual(['sftp://web1.example.test', 'deploy'])
    })
  })

  it('reveals a secret by its id, and keeps it nowhere once hidden', async () => {
    const { stub } = await open({ RevealSecret: { data: { revealSecret: SECRET } } })
    show()

    press('Show secret of upload of web')
    expect(await screen.findByText(SECRET)).toBeInTheDocument()
    expect(callsOf(stub.calls, 'RevealSecret')[0]?.variables).toStrictEqual({ id: 'sec-cred-1' })

    press('Hide secret of upload of web')
    expect(screen.queryByText(SECRET)).not.toBeInTheDocument()
  })
})

/** A paste of this text. As in a browser, the clipboard has nothing under another type. */
const pasted = (text: string) => ({ clipboardData: { getData: (type: string) => (type === 'text' ? text : '') } })

describe('a new credential', () => {
  const openForm = async (replies: GraphQLReplies = {}) => {
    const rendered = await open(replies, [])
    show()
    press('Add credential to web')
    expect(screen.getByLabelText('Label')).toHaveFocus()

    return rendered
  }

  const type = () => {
    fireEvent.change(screen.getByLabelText('Kind'), { target: { value: 'API_KEY' } })
    fill('Label', 'billing')
    fill('Address', 'https://api.example.test')
    fill('Username', 'robot')
    fill('Secret', SECRET)
    fill('Notes', 'Rotated yearly.')
  }

  it('is asked in a form that the cross leaves', async () => {
    await openForm()

    expectFormCross(button('Cancel credential form'), 'Cancel')
    expectSaveButton(button('Save new credential'), 'Save new credential')
    expectPasswordToggle(screen.getByLabelText('Secret'), 'secret')
    expect(screen.getByRole('group', { name: 'New credential' })).toMatchSnapshot()

    press('Cancel credential form')
    expect(screen.queryByRole('group', { name: 'New credential' })).not.toBeInTheDocument()
  })

  it('is sent with what is typed, and the domain is read again', async () => {
    const { stub } = await openForm({ CreateServiceCredential: { data: { createServiceCredential: { id: 'cred-3' } } } })
    type()

    press('Save new credential')

    expect(await sent(stub.calls, 'CreateServiceCredential')).toStrictEqual({
      idService: 'svc-1',
      input: {
        kind: 'API_KEY',
        label: 'billing',
        url: 'https://api.example.test',
        username: 'robot',
        secret: SECRET,
        notes: 'Rotated yearly.'
      }
    })
    expect(callsOf(stub.calls, 'CreateServiceCredential')[0]?.url).toBe(ENDPOINT.adminResource)
    await waitFor(() => {
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })
    expect(screen.queryByRole('group', { name: 'New credential' })).not.toBeInTheDocument()
  })

  it.each(['line one\nline two', 'line one\r\nline two', 'a\rb'])(
    'refuses a pasted text of several lines, which the field would join (%j)',
    async (text) => {
      await openForm()

      const kept = fireEvent.paste(screen.getByLabelText('Secret'), pasted(text))

      expect(kept).toBe(false)
      expect(await screen.findByText(CREDENTIAL_SECRET_MULTILINE)).toBeInTheDocument()
    }
  )

  it('takes the sentence about a refused paste away once the field is written in', async () => {
    await openForm()
    fireEvent.paste(screen.getByLabelText('Secret'), pasted('one\ntwo'))
    await screen.findByText(CREDENTIAL_SECRET_MULTILINE)

    fill('Secret', SECRET)

    await waitFor(() => {
      expect(screen.queryByText(CREDENTIAL_SECRET_MULTILINE)).not.toBeInTheDocument()
    })
  })

  it('leaves what is wrong with another field in place when the secret is written', async () => {
    await openForm()
    press('Save new credential')
    await screen.findByText('Enter a label.')

    fill('Secret', SECRET)

    await waitFor(() => {
      expect(screen.queryByText(SECRET_MISSING)).not.toBeInTheDocument()
    })
    expect(screen.getByText('Enter a label.')).toBeInTheDocument()
  })

  it.each(['one line', 'one line\n', 'one line\r\n\r\n'])('lets one line be pasted (%j)', async (text) => {
    await openForm()

    const kept = fireEvent.paste(screen.getByLabelText('Secret'), pasted(text))

    expect(kept).toBe(true)
    expect(screen.queryByText(CREDENTIAL_SECRET_MULTILINE)).not.toBeInTheDocument()
  })

  it('is not sent without a secret', async () => {
    const { stub } = await openForm()
    fill('Label', 'billing')

    press('Save new credential')

    expect(await screen.findByText(SECRET_MISSING)).toBeInTheDocument()
    expect(callsOf(stub.calls, 'CreateServiceCredential')).toHaveLength(0)
  })

  it.each([
    ['BAD_USER_INPUT', CREDENTIAL_REFUSED],
    ['CONFLICT', CREDENTIAL_LABEL_TAKEN],
    ['NOT_FOUND', CREDENTIAL_SERVICE_GONE],
    ['INTERNAL', CREDENTIAL_SAVE_UNAVAILABLE]
  ])('keeps the form, empties the secret and says why it was refused (%s)', async (code, sentence) => {
    await openForm({ CreateServiceCredential: refusedWithCode(code, 'a message of the service') })
    type()

    press('Save new credential')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
    expect(screen.getByLabelText('Secret')).toHaveValue('')
    expect(screen.getByLabelText('Label')).toHaveValue('billing')
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })
})

describe('a saved credential', () => {
  const edit = async (replies: GraphQLReplies = {}) => {
    const rendered = await open(replies)
    show()
    press('Edit credential upload of web')

    return rendered
  }

  const UPDATED = { UpdateServiceCredential: { data: { updateServiceCredential: { id: 'cred-1' } } } }

  it('is edited in place, its fields filled and its secret empty', async () => {
    await edit()

    expect(screen.getByLabelText('Kind')).toHaveValue('SFTP')
    expect(screen.getByLabelText('Label')).toHaveValue('upload')
    expect(screen.getByLabelText('Address')).toHaveValue('sftp://web1.example.test')
    expect(screen.getByLabelText('Username')).toHaveValue('deploy')
    expect(screen.getByLabelText('Notes')).toHaveValue('From the office only.')
    expect(screen.getByLabelText('Secret')).toHaveValue('')
    expect(screen.getByText('A secret is stored. Leave this empty to keep it.')).toBeInTheDocument()
    expectSaveButton(button('Save credential'), 'Save credential')

    press('Cancel credential form')
    expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
  })

  it('keeps the stored secret when none is typed', async () => {
    const { stub } = await edit(UPDATED)
    fill('Label', 'upload-2')

    press('Save credential')

    expect(await sent(stub.calls, 'UpdateServiceCredential')).toStrictEqual({
      id: 'cred-1',
      input: {
        kind: 'SFTP',
        label: 'upload-2',
        url: 'sftp://web1.example.test',
        username: 'deploy',
        notes: 'From the office only.'
      }
    })
    await waitFor(() => {
      expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
    })
  })

  it('sends a typed secret, and null for what was emptied', async () => {
    const { stub } = await edit(UPDATED)
    fill('Secret', SECRET)
    fill('Address', '')
    fill('Username', '')
    fill('Notes', '')

    press('Save credential')

    expect(await sent(stub.calls, 'UpdateServiceCredential')).toStrictEqual({
      id: 'cred-1',
      input: { kind: 'SFTP', label: 'upload', url: null, username: null, notes: null, secret: SECRET }
    })
  })

  it('edits one with nothing but its secret', async () => {
    await open()
    show()
    press('Edit credential panel-2 of web')

    expect(screen.getByLabelText('Address')).toHaveValue('')
    expect(screen.getByLabelText('Username')).toHaveValue('')
    expect(screen.getByLabelText('Notes')).toHaveValue('')
  })

  it.each([
    ['NOT_FOUND', CREDENTIAL_GONE],
    ['CONFLICT', CREDENTIAL_LABEL_TAKEN]
  ])('says why it was refused (%s)', async (code, sentence) => {
    await edit({ UpdateServiceCredential: refusedWithCode(code, 'a message of the service') })

    press('Save credential')

    await findErrorToast(sentence)
    expect(screen.getByLabelText('Label')).toHaveAttribute('aria-invalid', String(code === 'CONFLICT'))
  })

  it('is deleted after a confirmation, and the domain is read again', async () => {
    const { stub } = await open({ DeleteServiceCredential: { data: { deleteServiceCredential: true } } })
    show()

    press('Delete credential upload of web')
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this credential?' })
    expect(dialog).toHaveTextContent('upload and its stored secret will be deleted. This cannot be undone.')
    expectDeleteAnswers(dialog, 'Delete credential')
    expect(callsOf(stub.calls, 'DeleteServiceCredential')).toHaveLength(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete credential' }))

    expect(await sent(stub.calls, 'DeleteServiceCredential')).toStrictEqual({ id: 'cred-1' })
    await findToast('Deleted the credential upload.')
    await waitFor(() => {
      expect(callsOf(stub.calls, 'Domain')).toHaveLength(2)
    })
  })

  it.each([
    ['NOT_FOUND', CREDENTIAL_GONE],
    ['INTERNAL', CREDENTIAL_DELETE_UNAVAILABLE]
  ])('says why it was not deleted (%s), until the next action', async (code, sentence) => {
    const { stub } = await open({ DeleteServiceCredential: refusedWithCode(code, 'a message of the service') })
    show()
    press('Delete credential upload of web')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete credential' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'Domain')).toHaveLength(1)

    press('Add credential to web')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('forgets a refused delete once one works', async () => {
    await open({
      DeleteServiceCredential: [
        refusedWithCode('INTERNAL', 'a message of the service'),
        { data: { deleteServiceCredential: true } }
      ]
    })
    show()
    const remove = async () => {
      press('Delete credential upload of web')
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete credential' }))
    }

    await remove()
    expect(await screen.findByRole('alert')).toHaveTextContent(CREDENTIAL_DELETE_UNAVAILABLE)
    await remove()

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})
