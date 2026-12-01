import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconArrowDown, IconArrowUp, IconPen, IconPlus, IconTrash, IconX } from '@/components/ui/icons'
import { SERVER_GONE } from '@/servers/messages'
import {
  ENDPOINT_DELETE_UNAVAILABLE,
  ENDPOINT_GONE,
  ENDPOINT_IN_USE,
  ENDPOINT_REFUSED,
  ENDPOINT_SAVE_UNAVAILABLE,
  JUMP_USERS_UNAVAILABLE,
  SERVER_LOAD_UNAVAILABLE
} from '@/ssh/messages'

import { datacenterDetail } from '../helpers/datacenters'
import { fill, press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectIconButton, expectOff, expectOn, expectSaveButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { serversPage } from '../helpers/servers'
import { knockPort, sshEndpoint, sshHop, sshJumpUsers, sshServer } from '../helpers/ssh'
import { findToast } from '../helpers/toasts'

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const SET = { data: { setSshEndpoint: { idServer: 'srv-1' } } }

const KNOCKING = sshEndpoint({
  port: 2222,
  knockSequence: [knockPort(7000), knockPort(8000, 'UDP'), knockPort(9000)],
  knockCloseSequence: [knockPort(9001)],
  knockDelayMs: 100,
  knockOpenSeconds: 30,
  idJumpUser: 'usr-9',
  jumps: [sshHop(), sshHop({ idServer: 'srv-8', serverName: 'inner', username: 'hop', host: '2001:db8::7', port: 22 })]
})

/** The page of `srv-1`: with no endpoint and no user unless `replies` says otherwise. */
const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ SshServer: sshServer(), SshJumpUsers: sshJumpUsers(), ...replies })
  const rendered = await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'SSH address' })

  return { stub, ...rendered }
}

const card = () => within(screen.getByRole('region', { name: 'SSH address' }))
const lines = () =>
  [...screen.getByRole('region', { name: 'SSH address' }).querySelectorAll('dl > div')].map((line) => [
    line.querySelector('dt')?.textContent,
    line.querySelector('dd')?.textContent
  ])
const button = (name: string) => screen.getByRole('button', { name })

/** Opens the form and waits for its fields, which need the users to pass through. */
const edit = async (name = 'Edit SSH address') => {
  press(name)
  await screen.findByLabelText('Host')
}

const save = () => {
  press('Save SSH address')
}

const sent = async (calls: readonly GraphQLCall[]) => {
  await waitFor(() => {
    expect(callsOf(calls, 'SetSshEndpoint')).toHaveLength(1)
  })

  return callsOf(calls, 'SetSshEndpoint')[0]?.variables
}

describe('the page of a server', () => {
  it('heads with the server, its datacenter and its notes', async () => {
    await open({ SshServer: sshServer({ notes: 'Rack 3.' }) })

    expect(screen.getByRole('heading', { level: 1, name: 'server-1' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Falkenstein' })).toHaveAttribute('href', '/datacenters/dc-1')
    expect(screen.getByRole('link', { name: 'Falkenstein' }).parentElement).toHaveTextContent(/^Server of Falkenstein$/)
    expect(screen.getByText('Rack 3.')).toHaveClass('italic')
    expect(screen.queryByText('Loading the server…')).not.toBeInTheDocument()
  })

  it('writes no note for a server with none', async () => {
    await open()

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.children).toHaveLength(2)
  })

  it('asks for this server of the resource service', async () => {
    const { stub } = await open()

    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
    expect(callsOf(stub.calls, 'SshServer')[0]).toMatchObject({
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'srv-1' }
    })
  })

  it('says it is loading until it is read', async () => {
    stubGraphQL({ SshServer: { pending: true } })
    await renderRoute('/servers/srv-1')

    expect(await screen.findByText('Loading the server…')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Server' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'SSH address' })).not.toBeInTheDocument()
  })

  it.each([
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SERVER_LOAD_UNAVAILABLE]
  ])('says its own sentence for a server it cannot read (%s)', async (code, sentence) => {
    stubGraphQL({ SshServer: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/servers/srv-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText('Loading the server…')).not.toBeInTheDocument()
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'SSH address' })).not.toBeInTheDocument()
  })

  it('asks the service again each time it is opened', async () => {
    const { stub, router } = await open({ Datacenter: datacenterDetail(1), Servers: serversPage([]) })

    await router.navigate({ to: '/datacenters/$id', params: { id: 'dc-1' } })
    await screen.findByRole('region', { name: 'Servers' })
    await router.navigate({ to: '/servers/$id', params: { id: 'srv-1' } })

    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshServer')).toHaveLength(2)
    })
  })
})

describe('the SSH address of a server', () => {
  it('says there is none yet, and offers to add one', async () => {
    await open()

    expect(card().getByText('No SSH address yet.')).toBeInTheDocument()
    expectIconButton(card().getByRole('button', { name: 'Add SSH address' }), 'Add SSH address', IconPlus)
    expect(card().queryByRole('button', { name: 'Delete SSH address' })).not.toBeInTheDocument()
    expect(card().queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('writes a direct address with no knock', async () => {
    await open({ SshServer: sshServer({ sshEndpoint: sshEndpoint() }) })

    expect(lines()).toStrictEqual([
      ['Host', 'web1.example.test'],
      ['SSH port', '22'],
      ['Reached', 'Directly'],
      ['Port knocking', '—']
    ])
    expectIconButton(card().getByRole('button', { name: 'Edit SSH address' }), 'Edit SSH address', IconPen)
    expectIconButton(card().getByRole('button', { name: 'Delete SSH address' }), 'Delete SSH address', IconTrash)
    expect(card().queryByText('No SSH address yet.')).not.toBeInTheDocument()
  })

  it('writes the knock, its times and the route, each host a link to its page', async () => {
    await open({ SshServer: sshServer({ sshEndpoint: KNOCKING }) })

    expect(lines()).toStrictEqual([
      ['Host', 'web1.example.test'],
      ['SSH port', '2222'],
      ['Reached', 'bastionjump@bastion.example.test:2200innerhop@[2001:db8::7]:22'],
      ['Port knocking', '7000/tcp → 8000/udp → 9000/tcp'],
      ['Closing knock', '9001/tcp'],
      ['Pause between knocks', '100 ms'],
      ['Port stays open for', '30 seconds']
    ])
    expect(card().getByRole('link', { name: 'bastion' })).toHaveAttribute('href', '/servers/srv-9')
    expect(card().getByRole('link', { name: 'inner' })).toHaveAttribute('href', '/servers/srv-8')
  })

  it('writes a dash for a knock with no closing and no times, and a pause of none as it is', async () => {
    await open({ SshServer: sshServer({ sshEndpoint: sshEndpoint({ knockSequence: [knockPort(1)] }) }) })

    expect(lines().slice(4)).toStrictEqual([
      ['Closing knock', '—'],
      ['Pause between knocks', '—'],
      ['Port stays open for', '—']
    ])
  })

  it('writes a pause of 0', async () => {
    await open({
      SshServer: sshServer({ sshEndpoint: sshEndpoint({ knockSequence: [knockPort(1)], knockDelayMs: 0 }) })
    })

    expect(lines()[5]).toStrictEqual(['Pause between knocks', '0 ms'])
  })
})

describe('the form of the SSH address', () => {
  it('waits for the users to pass through, and can be left meanwhile', async () => {
    await open({ SshJumpUsers: { pending: true } })

    press('Add SSH address')

    expect(card().getByText('Loading the form…')).toBeInTheDocument()
    expect(card().queryByRole('textbox')).not.toBeInTheDocument()
    expect(card().queryByRole('button', { name: 'Add SSH address' })).not.toBeInTheDocument()
    expectIconButton(button('Cancel SSH address form'), 'Cancel', IconX)
    // The cross stands at the right of the card's heading, and is the only way out there is.
    const head = card().getByRole('heading', { level: 2, name: 'SSH address' }).parentElement
    expect(head).toHaveClass('flex', 'justify-between')
    expect(button('Cancel SSH address form').parentElement).toBe(head)
    expect(head?.lastElementChild).toBe(button('Cancel SSH address form'))
    expect(card().getAllByRole('button')).toHaveLength(1)

    press('Cancel SSH address form')

    expect(card().getByText('No SSH address yet.')).toBeInTheDocument()
  })

  it('says it could not read the users to pass through, and can be left', async () => {
    await open({ SshJumpUsers: refusedWithCode('INTERNAL', 'x') })

    press('Add SSH address')

    expect(await card().findByRole('alert')).toHaveTextContent(JUMP_USERS_UNAVAILABLE)
    expect(card().queryByText('Loading the form…')).not.toBeInTheDocument()
    expect(card().getAllByRole('button')).toHaveLength(1)
    press('Cancel SSH address form')
    expect(card().queryByRole('alert')).not.toBeInTheDocument()
  })

  it('starts blank on port 22 and reached directly, with the users of the other servers to pass through', async () => {
    const { stub } = await open()

    await edit('Add SSH address')

    expect(callsOf(stub.calls, 'SshJumpUsers')[0]?.variables).toStrictEqual({ idServer: 'srv-1' })
    expect(screen.getByLabelText('Host')).toHaveValue('')
    expect(screen.getByLabelText('SSH port')).toHaveValue('22')
    expect(screen.getByLabelText('Reached through')).toHaveValue('')
    expect(
      [...screen.getByLabelText('Reached through').querySelectorAll('option')].map((option) => option.textContent)
    ).toStrictEqual(['Directly', 'bastion-9 (Helsinki): jump-9', 'bastion-10 (Helsinki): jump-10'])
    expect(screen.queryByLabelText('Port of knock 1')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Pause between knocks (ms)')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add closing port' })).not.toBeInTheDocument()
    expectSaveButton(button('Save SSH address'), 'Save SSH address')
    expect(card().getAllByRole('button', { name: /^Cancel/ })).toHaveLength(1)
    expectIconButton(button('Add knock port'), 'Add knock port', IconPlus)
  })

  it('sends the least an address is, closes, and reads the server again', async () => {
    const { stub } = await open({
      SetSshEndpoint: SET,
      SshServer: [sshServer(), sshServer({ sshEndpoint: sshEndpoint() })]
    })
    await edit('Add SSH address')

    fill('Host', 'web1.example.test')
    save()

    expect(await sent(stub.calls)).toStrictEqual({
      idServer: 'srv-1',
      input: {
        host: 'web1.example.test',
        port: 22,
        knockSequence: [],
        knockCloseSequence: [],
        knockDelayMs: null,
        knockOpenSeconds: null,
        idJumpUser: null
      }
    })
    expect(await card().findByText('web1.example.test')).toBeInTheDocument()
    expect(screen.queryByLabelText('Host')).not.toBeInTheDocument()
  })

  it('holds what is saved, and sends it back with the knock in the order the admin gave it', async () => {
    const { stub } = await open({ SshServer: sshServer({ sshEndpoint: KNOCKING }), SetSshEndpoint: SET })
    await edit()

    expect(screen.getByLabelText('Reached through')).toHaveValue('usr-9')
    expect(screen.getByLabelText('Port of knock 2')).toHaveValue('8000')
    expect(screen.getByLabelText('Protocol of knock 2')).toHaveValue('UDP')
    expect(screen.getByLabelText('Port of closing 1')).toHaveValue('9001')
    expect(screen.getByLabelText('Pause between knocks (ms)')).toHaveValue('100')
    expect(screen.getByLabelText('Port stays open for (seconds)')).toHaveValue('30')
    expectIconButton(button('Move knock 2 up'), 'Move up', IconArrowUp)
    expectIconButton(button('Move knock 2 down'), 'Move down', IconArrowDown)
    expectIconButton(button('Remove knock 2'), 'Remove port', IconTrash)
    expectOff(button('Move knock 1 up'))
    expectOn(button('Move knock 1 down'))
    expectOff(button('Move knock 3 down'))
    expectOn(button('Move knock 3 up'))

    // From the middle: up and down are told apart.
    press('Move knock 2 down')
    press('Move knock 2 up')
    press('Add closing port')
    fill('Port of closing 2', '9002')
    fireEvent.change(screen.getByLabelText('Protocol of closing 2'), { target: { value: 'UDP' } })
    press('Move closing 2 up')
    save()

    expect(await sent(stub.calls)).toStrictEqual({
      idServer: 'srv-1',
      input: {
        host: 'web1.example.test',
        port: 2222,
        knockSequence: [knockPort(9000), knockPort(7000), knockPort(8000, 'UDP')],
        knockCloseSequence: [knockPort(9002, 'UDP'), knockPort(9001)],
        knockDelayMs: 100,
        knockOpenSeconds: 30,
        idJumpUser: 'usr-9'
      }
    })
  })

  it('removes one knock port and one closing port', async () => {
    const { stub } = await open({ SshServer: sshServer({ sshEndpoint: KNOCKING }), SetSshEndpoint: SET })
    await edit()

    press('Remove knock 2')
    press('Remove closing 1')
    save()

    expect((await sent(stub.calls))?.['input']).toMatchObject({
      knockSequence: [knockPort(7000), knockPort(9000)],
      knockCloseSequence: [],
      knockDelayMs: 100,
      knockOpenSeconds: 30
    })
  })

  it('drops the closing knock and the times with the last knock port, mistakes included', async () => {
    const { stub } = await open({
      SshServer: sshServer({
        sshEndpoint: sshEndpoint({ knockSequence: [knockPort(1)], knockCloseSequence: [knockPort(2)] })
      }),
      SetSshEndpoint: SET
    })
    await edit()
    fill('Port of closing 1', 'not a port')
    fill('Pause between knocks (ms)', 'soon')
    fill('Port stays open for (seconds)', 'long')

    press('Remove knock 1')
    expect(screen.queryByLabelText('Port of closing 1')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Pause between knocks (ms)')).not.toBeInTheDocument()
    // A new knock starts with nothing of the one before.
    press('Add knock port')
    expect(screen.getByLabelText('Port of knock 1')).toHaveValue('')
    expect(screen.getByLabelText('Protocol of knock 1')).toHaveValue('TCP')
    expect(screen.queryByLabelText('Port of closing 1')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Pause between knocks (ms)')).toHaveValue('')
    expect(screen.getByLabelText('Port stays open for (seconds)')).toHaveValue('')
    fill('Port of knock 1', '5')
    save()

    expect((await sent(stub.calls))?.['input']).toMatchObject({
      knockSequence: [knockPort(5)],
      knockCloseSequence: [],
      knockDelayMs: null,
      knockOpenSeconds: null
    })
  })

  it('stops adding at sixteen knock ports', async () => {
    const ports = Array.from({ length: 15 }, (_, index) => knockPort(index + 1))
    await open({ SshServer: sshServer({ sshEndpoint: sshEndpoint({ knockSequence: ports }) }) })
    await edit()

    expectOn(button('Add knock port'))
    press('Add knock port')

    expectOff(button('Add knock port'))
  })

  it('says what is wrong with each field, and sends nothing', async () => {
    const { stub } = await open({ SshServer: sshServer({ sshEndpoint: KNOCKING }) })
    await edit()

    fill('Host', 'root@web1')
    fill('SSH port', '0')
    fill('Port of knock 1', '')
    fill('Port of closing 1', 'x')
    fill('Pause between knocks (ms)', '-1')
    fill('Port stays open for (seconds)', '0')
    save()

    await waitFor(() => {
      expect(screen.getAllByRole('alert')).toHaveLength(6)
    })
    expect(callsOf(stub.calls, 'SetSshEndpoint')).toHaveLength(0)
    for (const label of [
      'Host',
      'SSH port',
      'Port of knock 1',
      'Port of closing 1',
      'Pause between knocks (ms)',
      'Port stays open for (seconds)'
    ]) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    }
  })

  it.each([
    ['BAD_USER_INPUT', ENDPOINT_REFUSED],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', ENDPOINT_SAVE_UNAVAILABLE]
  ])('keeps the form and says its own sentence for %s', async (code, sentence) => {
    await open({ SetSshEndpoint: refusedWithCode(code, 'a message of the service') })
    await edit('Add SSH address')

    expect(card().queryByRole('alert')).not.toBeInTheDocument()
    fill('Host', 'web1')
    save()

    expect(await card().findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.getByLabelText('Host')).toHaveValue('web1')
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
  })

  it('closes on Cancel without sending anything', async () => {
    const { stub } = await open({ SshServer: sshServer({ sshEndpoint: sshEndpoint() }) })
    await edit()

    press('Cancel SSH address form')

    expect(screen.queryByLabelText('Host')).not.toBeInTheDocument()
    expect(card().getByText('web1.example.test')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'SetSshEndpoint')).toHaveLength(0)
  })

  it('asks for the users to pass through each time it is opened', async () => {
    const { stub } = await open()
    await edit('Add SSH address')
    press('Cancel SSH address form')
    await edit('Add SSH address')

    await waitFor(() => {
      expect(callsOf(stub.calls, 'SshJumpUsers')).toHaveLength(2)
    })
  })
})

describe('deleting the SSH address', () => {
  const ask = async (replies: GraphQLReplies = {}) => {
    const opened = await open({ SshServer: sshServer({ sshEndpoint: sshEndpoint() }), ...replies })
    press('Delete SSH address')

    return { ...opened, dialog: await screen.findByRole('alertdialog') }
  }
  const confirm = (dialog: HTMLElement) => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete SSH address' }))
  }

  it('asks first, and says what goes', async () => {
    const { stub, dialog } = await ask()

    expect(within(dialog).getByRole('heading')).toHaveTextContent('Delete the SSH address?')
    expect(dialog).toHaveTextContent(
      'The address, the knock and the route of this server will be deleted. Its users stay. This cannot be undone.'
    )
    expectDeleteAnswers(dialog, 'Delete SSH address')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))
    expect(callsOf(stub.calls, 'DeleteSshEndpoint')).toHaveLength(0)
  })

  it('deletes, says it, and reads the server again', async () => {
    const { stub, dialog } = await ask({
      DeleteSshEndpoint: { data: { deleteSshEndpoint: true } },
      SshServer: [sshServer({ sshEndpoint: sshEndpoint() }), sshServer()]
    })

    confirm(dialog)

    await findToast('Deleted the SSH address.')
    expect(await card().findByText('No SSH address yet.')).toBeInTheDocument()
    expect(callsOf(stub.calls, 'DeleteSshEndpoint')[0]?.variables).toStrictEqual({ idServer: 'srv-1' })
  })

  it.each([
    ['CONFLICT', ENDPOINT_IN_USE],
    ['NOT_FOUND', ENDPOINT_GONE],
    ['INTERNAL', ENDPOINT_DELETE_UNAVAILABLE]
  ])('says its own sentence for %s, and leaves the server alone', async (code, sentence) => {
    const { stub, dialog } = await ask({ DeleteSshEndpoint: refusedWithCode(code, 'a message of the service') })

    confirm(dialog)

    expect(await card().findByRole('alert')).toHaveTextContent(sentence)
    expect(callsOf(stub.calls, 'SshServer')).toHaveLength(1)
  })

  it('drops the sentence of a refusal when the form is opened, and when the next delete works', async () => {
    const { dialog } = await ask({
      DeleteSshEndpoint: [
        refusedWithCode('CONFLICT', 'x'),
        refusedWithCode('CONFLICT', 'x'),
        { data: { deleteSshEndpoint: true } }
      ]
    })
    confirm(dialog)
    await card().findByRole('alert')

    await edit()
    expect(card().queryByRole('alert')).not.toBeInTheDocument()
    press('Cancel SSH address form')

    press('Delete SSH address')
    confirm(await screen.findByRole('alertdialog'))
    await card().findByRole('alert')
    press('Delete SSH address')
    confirm(await screen.findByRole('alertdialog'))

    await findToast('Deleted the SSH address.')
    expect(card().queryByRole('alert')).not.toBeInTheDocument()
  })
})
