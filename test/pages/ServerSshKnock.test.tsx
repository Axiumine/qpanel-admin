import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { IconLock, IconLockOpen } from '@/components/ui/icons'
import { ENDPOINT_GONE, KNOCK_RATE_LIMITED, KNOCK_REFUSED, KNOCK_UNAVAILABLE, knockSent } from '@/ssh/messages'

import { press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { knockPort, sshAddress, sshEndpoint, sshHop, sshServer, sshUser } from '../helpers/ssh'
import { findToast, toastItems } from '../helpers/toasts'

const OPEN = 'Send knock to open the SSH port of server-1'
const CLOSE = 'Send knock to close the SSH port of server-1'
const SENT = { data: { knockServer: true } }

const knocking = (overrides: Record<string, unknown> = {}) =>
  sshEndpoint({ knockSequence: [knockPort(7000)], knockCloseSequence: [knockPort(9000)], ...overrides })

const showCommands = async (endpoint: unknown, replies: GraphQLReplies = {}, server: Record<string, unknown> = {}) => {
  const stub = stubGraphQL({
    SshServer: sshServer({ sshEndpoint: endpoint, sshUsers: [sshUser(1)], ...server }),
    ...replies
  })
  await renderRoute('/servers/srv-1')
  await screen.findByRole('region', { name: 'SSH users' })
  press('Show commands of user-1')

  return stub
}

const commands = () => within(screen.getByRole('region', { name: 'Commands of user-1' }))
const button = (name: string) => screen.getByRole('button', { name })
const knocks = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'KnockServer')

describe('the knock qPanel sends', () => {
  it('has a button that opens the port and one that closes it, and says where the knock goes', async () => {
    await showCommands(knocking())

    expectIconButton(button(OPEN), 'Send knock (open)', IconLockOpen)
    expectIconButton(button(CLOSE), 'Send knock (close)', IconLock)
    expectOn(button(OPEN))
    expectOn(button(CLOSE))
    expect(commands().getByText('qPanel sends the knock to web1.example.test.')).toBeInTheDocument()
    expect(commands().queryByRole('alert')).not.toBeInTheDocument()
  })

  it('has no button that closes a port with no sequence for that', async () => {
    await showCommands(knocking({ knockCloseSequence: [] }))

    expect(button(OPEN)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: CLOSE })).not.toBeInTheDocument()
  })

  it.each([
    ['has no knock sequence', sshEndpoint({ knockCloseSequence: [knockPort(9000)] })],
    ['is reached through another host', knocking({ jumps: [sshHop()] })]
  ])('has no button for a server that %s', async (_label, endpoint) => {
    await showCommands(endpoint)

    expect(screen.queryByRole('button', { name: OPEN })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: CLOSE })).not.toBeInTheDocument()
    expect(commands().queryByText(/qPanel sends the knock/)).not.toBeInTheDocument()
  })

  it('goes to the main address, whatever address the commands are written for', async () => {
    await showCommands(knocking(), {}, { sshAddresses: [sshAddress(1)] })

    expect(commands().getByText('qPanel sends the knock to web1.example.test.')).toBeInTheDocument()
  })

  it.each([
    ['OPEN', OPEN],
    ['CLOSE', CLOSE]
  ] as const)('asks the service for the %s sequence of this server, and says the packets were sent', async (sequence, name) => {
    const { calls } = await showCommands(knocking(), { KnockServer: SENT })

    press(name)

    await findToast(knockSent(sequence, 'server-1'))
    expect(knocks(calls).map((call) => call.variables)).toStrictEqual([{ idServer: 'srv-1', sequence }])
    expect(knocks(calls)[0]?.url).toContain('admin-authenticated-resource')
    await waitFor(() => {
      expectOn(button(OPEN))
    })
    expectOn(button(CLOSE))
    expect(commands().queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sends no second knock while one is under way', async () => {
    const { calls } = await showCommands(knocking(), { KnockServer: { pending: true } })

    press(OPEN)

    await waitFor(() => {
      expectOff(button(OPEN))
    })
    expectOff(button(CLOSE))

    press(OPEN)
    press(CLOSE)

    expect(knocks(calls)).toHaveLength(1)
    expect(toastItems()).toHaveLength(0)
  })

  it.each([
    ['BAD_USER_INPUT', KNOCK_REFUSED],
    ['NOT_FOUND', ENDPOINT_GONE],
    ['RATE_LIMITED', KNOCK_RATE_LIMITED],
    ['INTERNAL', KNOCK_UNAVAILABLE]
  ])('says why nothing was sent: %s', async (code, message) => {
    await showCommands(knocking(), { KnockServer: refusedWithCode(code, 'a message of the service') })

    press(OPEN)

    expect(await commands().findByRole('alert')).toHaveTextContent(message)
    expect(toastItems()).toHaveLength(0)
    expectOn(button(OPEN))
  })

  it('says nothing was sent when the service could not send the packets', async () => {
    await showCommands(knocking(), { KnockServer: { data: { knockServer: false } } })

    press(OPEN)

    expect(await commands().findByRole('alert')).toHaveTextContent(KNOCK_UNAVAILABLE)
    expect(toastItems()).toHaveLength(0)
    expectOn(button(OPEN))
  })

  it('takes the last refusal away when it tries again', async () => {
    await showCommands(knocking(), {
      KnockServer: [refusedWithCode('INTERNAL', 'a message of the service'), { pending: true }]
    })
    press(OPEN)
    await commands().findByRole('alert')

    press(OPEN)

    await waitFor(() => {
      expect(commands().queryByRole('alert')).not.toBeInTheDocument()
    })
  })
})

describe('one knock at a time for a server', () => {
  const held = () => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })

    return { gate, release }
  }
  const TWO = { sshUsers: [sshUser(1), sshUser(2)] }

  it('holds the buttons of every user, and of a panel opened again, until the sequence has left', async () => {
    const sending = held()
    const { calls } = await showCommands(knocking(), { KnockServer: { ...SENT, gate: sending.gate } }, TWO)
    press('Show commands of user-2')
    const all = () => screen.getAllByRole('button', { name: OPEN })
    expect(all()).toHaveLength(2)

    fireEvent.click(all()[0] as HTMLElement)

    await waitFor(() => {
      expectOff(all()[1] as HTMLElement)
    })
    fireEvent.click(all()[1] as HTMLElement)
    press('Hide commands of user-1')
    press('Show commands of user-1')
    for (const one of all()) expectOff(one)
    expect(knocks(calls)).toHaveLength(1)

    sending.release()

    await waitFor(() => {
      for (const one of all()) expectOn(one)
    })
  })

  it('says in a toast a refusal that comes after its panel was closed', async () => {
    const sending = held()
    await showCommands(knocking(), {
      KnockServer: { ...refusedWithCode('BAD_USER_INPUT', 'a message of the service'), gate: sending.gate }
    })
    press(OPEN)
    press('Hide commands of user-1')

    sending.release()

    expect(await screen.findByText(`Earlier action not done. ${KNOCK_REFUSED}`)).toBeInTheDocument()
  })
})
