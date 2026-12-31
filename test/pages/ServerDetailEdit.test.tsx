import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SERVER_NAME_TAKEN } from '@/servers/messages'

import { callsOf, waitForCalls } from '../helpers/calls'
import { fill, press } from '../helpers/forms'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { isoImagesPage, serverHardware } from '../helpers/servers'
import { sshJumpUsers, sshServer } from '../helpers/ssh'
import { findErrorToast } from '../helpers/toasts'

const ADDRESSES = { publicIpv4: ['203.0.113.5'], notes: 'Rack 3.' }

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({
    SshServer: sshServer(ADDRESSES),
    SshJumpUsers: sshJumpUsers(),
    ServerHardware: serverHardware(1, { cpuCount: 8 }),
    IsoImageOptions: isoImagesPage(),
    UpdateServer: { data: { updateServer: { id: 'srv-1' } } },
    ...replies
  })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('heading', { level: 1, name: 'server-1' })

  return stub
}

const edit = async () => {
  press('Edit server')
  await screen.findByLabelText('Server name')
}

const form = () => screen.queryByRole('group', { name: 'Server server-1' })

describe('the edit of a server from its page', () => {
  it('has no form until the pen is pressed, and then one with what is saved', async () => {
    await open()
    expect(form()).not.toBeInTheDocument()

    await edit()

    const fields = within(screen.getByRole('group', { name: 'Server server-1' }))
    expect(fields.getByLabelText('Server name')).toHaveValue('server-1')
    expect(fields.getByLabelText('Public IPv4')).toHaveValue('203.0.113.5')
    expect(fields.getByLabelText('Server notes')).toHaveValue('Rack 3.')
    expect(fields.getByLabelText('vCPUs')).toHaveValue('8')
  })

  it('saves what was typed, closes the form and reads the server again', async () => {
    const stub = await open({ SshServer: [sshServer(ADDRESSES), sshServer({ name: 'renamed' })] })
    await edit()

    fill('Server name', 'renamed')
    press('Save server')

    expect(await screen.findByRole('heading', { level: 1, name: 'renamed' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Server name')).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'UpdateServer')[0]?.variables).toMatchObject({
      id: 'srv-1',
      input: { name: 'renamed', publicIpv4: ['203.0.113.5'], notes: 'Rack 3.', cpuCount: 8 }
    })
  })

  it('keeps the form and says why when the save is refused', async () => {
    const stub = await open({ UpdateServer: refusedWithCode('CONFLICT', 'a message of the service') })
    await edit()

    press('Save server')

    await waitForCalls(stub.calls, 'UpdateServer', 1)
    await findErrorToast(SERVER_NAME_TAKEN)
    expect(screen.getByLabelText('Server name')).toHaveAccessibleDescription(SERVER_NAME_TAKEN)
    expect(screen.getByLabelText('Server name')).toBeInvalid()
    expect(form()).toBeInTheDocument()
  })

  it('closes on the cross with nothing sent', async () => {
    const stub = await open()
    await edit()

    press('Cancel server form')

    expect(form()).not.toBeInTheDocument()
    expect(callsOf(stub.calls, 'UpdateServer')).toHaveLength(0)
  })
})
