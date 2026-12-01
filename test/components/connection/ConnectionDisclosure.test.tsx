import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { setAccessToken } from '@/api/tokenStore'
import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { useConnectionDisclosure } from '@/components/connection/ConnectionDisclosure'
import { IconChevronUp, IconPlug } from '@/components/ui/icons'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { CONNECTION_GONE, CONNECTION_LOAD_UNAVAILABLE, CONNECTION_UNWRITABLE } from '@/databases/messages'

import { accountConnectionReply, connectionNode, MONGODB, userConnectionReply } from '../../helpers/connection'
import { refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { expectIconButton } from '../../helpers/icons'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'

/** The two parts, drawn one after the other, as a table draws them in two places. */
const Disclosure = (props: { kind: CredentialKind; id: string; label: string; initiallyOpen: boolean }) => {
  const { button, panel } = useConnectionDisclosure(props)

  return (
    <>
      {button}
      {panel}
    </>
  )
}

const mount = (kind: CredentialKind = 'user', id = 'usr-1', label = 'app', initiallyOpen = false) => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()

  return render(
    <UrqlProvider value={client}>
      <Disclosure kind={kind} id={id} label={label} initiallyOpen={initiallyOpen} />
    </UrqlProvider>,
    { wrapper: ToastProvider }
  )
}

const toggle = (name = 'Show connection of app') => {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('useConnectionDisclosure', () => {
  it('is a closed button until it is pressed, and asks for nothing', () => {
    const stub = stubGraphQL({})
    mount()

    const button = screen.getByRole('button', { name: 'Show connection of app' })

    expectIconButton(button, 'Show connection', IconPlug)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name: 'Connection of app' })).not.toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })

  it('is open from the start where it is asked to be, asks the service at once, and can still be closed', async () => {
    const stub = stubGraphQL({ AppDatabaseUserConnection: userConnectionReply() })
    mount('user', 'usr-1', 'app', true)

    const button = screen.getByRole('button', { name: 'Hide connection of app' })

    expectIconButton(button, 'Hide connection', IconChevronUp)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const panel = screen.getByRole('region', { name: 'Connection of app' })
    expect(await within(panel).findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
    expect(stub.calls.map((call) => call.operationName)).toEqual(['AppDatabaseUserConnection'])

    fireEvent.click(button)

    expect(screen.queryByRole('region', { name: 'Connection of app' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show connection of app' })).toHaveAttribute('aria-expanded', 'false')
  })

  describe('of an application database user', () => {
    it('asks the service for the user by id, always from the service, and shows its panel with the mask', async () => {
      const stub = stubGraphQL({ AppDatabaseUserConnection: userConnectionReply({ roles: ['SELECT'] }) })
      mount('user', 'usr-7')

      toggle()

      const panel = screen.getByRole('region', { name: 'Connection of app' })
      expect(await within(panel).findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({
        operationName: 'AppDatabaseUserConnection',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'usr-7' }
      })
      expect(within(panel).getAllByRole('code')[0]).toHaveTextContent(
        `postgresql://app:${MASK}@db1.example.test:5432/shop?sslmode=disable`
      )
      expect(screen.getByRole('button', { name: 'Hide connection of app' })).toHaveAttribute('aria-expanded', 'true')
      expectIconButton(screen.getByRole('button', { name: 'Hide connection of app' }), 'Hide connection', IconChevronUp)
    })

    it('connects to the database of the user, on the instance of that database', async () => {
      stubGraphQL({
        AppDatabaseUserConnection: userConnectionReply(
          {},
          { engine: 'MYSQL', nodes: [connectionNode({ host: 'my.example.test', port: 3306 })] },
          'orders'
        )
      })
      mount()

      toggle()

      expect(await screen.findByText(`mysql://app:${MASK}@my.example.test:3306/orders`)).toBeInTheDocument()
    })

    it('takes the topology and the nodes as the service lists them', async () => {
      stubGraphQL({
        AppDatabaseUserConnection: userConnectionReply(
          {},
          {
            ...MONGODB,
            topology: 'REPLICA_SET',
            replicaSetName: 'rs0',
            nodes: [
              connectionNode({ host: 'a.example.test', port: 27_017 }),
              connectionNode({ host: 'b.example.test', port: 27_018, position: 1 })
            ]
          }
        )
      })
      mount()

      toggle()

      const text = (await screen.findAllByText(/^mongodb:\/\//)).map((element) => element.textContent).join(' ')
      expect(text).toContain('@a.example.test,b.example.test:27018/')
      expect(text).toContain('replicaSet=rs0')
    })

    it('points a sharded cluster at its mongos routers, by the role the service answers for each node', async () => {
      stubGraphQL({
        AppDatabaseUserConnection: userConnectionReply(
          {},
          {
            ...MONGODB,
            topology: 'SHARDED',
            nodes: [
              connectionNode({ host: 'config.example.test', port: 27_019, nodeRole: 'config' }),
              connectionNode({ host: 'router.example.test', port: 27_017, position: 1, nodeRole: 'mongos' })
            ]
          }
        )
      })
      mount()

      toggle()

      const text = (await screen.findAllByText(/^mongodb:\/\//)).map((element) => element.textContent).join(' ')
      expect(text).toContain('@router.example.test/')
      expect(text).not.toContain('config.example.test')
    })
  })

  describe('of a management account', () => {
    it('asks the service for the account by id and connects to the instance, with no database', async () => {
      const stub = stubGraphQL({
        DbAccountConnection: accountConnectionReply({ authDatabase: 'admin' }, MONGODB)
      })
      mount('account', 'acc-3', 'root')

      toggle('Show connection of root')

      const panel = screen.getByRole('region', { name: 'Connection of root' })
      expect(await within(panel).findByRole('region', { name: 'Connection strings' })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({ operationName: 'DbAccountConnection', variables: { id: 'acc-3' } })
      expect(within(panel).getAllByRole('code')[0]?.textContent).toBe(
        `mongodb://root:${MASK}@db1.example.test/?authSource=admin`
      )
    })

    it('asks the service for the account again each time it is opened', async () => {
      const stub = stubGraphQL({ DbAccountConnection: accountConnectionReply({ authDatabase: 'admin' }, MONGODB) })
      mount('account', 'acc-3', 'root')
      toggle('Show connection of root')
      await screen.findByRole('region', { name: 'Connection strings' })
      toggle('Hide connection of root')

      toggle('Show connection of root')
      await screen.findByRole('region', { name: 'Connection strings' })

      await waitFor(() => {
        expect(stub.calls.filter((call) => call.operationName === 'DbAccountConnection')).toHaveLength(2)
      })
    })
  })

  it('says it is loading until the service has answered', async () => {
    stubGraphQL({ AppDatabaseUserConnection: { pending: true } })
    mount()

    toggle()

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the connection details…')
    expect(screen.queryByRole('region', { name: 'Connection strings' })).not.toBeInTheDocument()
  })

  it.each([
    ['a user that is gone', 'NOT_FOUND', CONNECTION_GONE],
    ['any other refusal', 'INTERNAL', CONNECTION_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no outputs', async (_label, code, sentence) => {
    stubGraphQL({ AppDatabaseUserConnection: refusedWithCode(code, 'a message of the service') })
    mount()

    toggle()

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the connection details…')).not.toBeInTheDocument()
  })

  it('says its sentence for an account that cannot be reached', async () => {
    stubGraphQL({ DbAccountConnection: { networkError: 'offline' } })
    mount('account', 'acc-1', 'root')

    toggle('Show connection of root')

    expect(await screen.findByRole('alert')).toHaveTextContent(CONNECTION_LOAD_UNAVAILABLE)
  })

  it('says one sentence when the instance has nothing the library can write a connection to', async () => {
    stubGraphQL({ AppDatabaseUserConnection: userConnectionReply({}, { nodes: [] }) })
    mount()

    toggle()

    expect(await screen.findByRole('alert')).toHaveTextContent(CONNECTION_UNWRITABLE)
  })

  it('closes the panel, and drops what it held, when the button is pressed again', async () => {
    stubGraphQL({ AppDatabaseUserConnection: userConnectionReply(), RevealSecret: { data: { revealSecret: FAKE_PASSWORD } } })
    const { container } = mount()
    toggle()
    await screen.findByRole('region', { name: 'Connection strings' })
    fireEvent.click(screen.getByRole('button', { name: 'Reveal password in the connection of app' }))
    await waitFor(() => {
      expect(container.textContent).toContain(FAKE_PASSWORD)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Hide connection of app' }))

    expect(screen.queryByRole('region', { name: 'Connection of app' })).not.toBeInTheDocument()
    expect(container.textContent).not.toContain(FAKE_PASSWORD)
    expect(screen.getByRole('button', { name: 'Show connection of app' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('asks the service again each time it is opened, and shows the masked outputs again, not the password of the last time', async () => {
    const stub = stubGraphQL({
      AppDatabaseUserConnection: userConnectionReply(),
      RevealSecret: { data: { revealSecret: FAKE_PASSWORD } }
    })
    const { container } = mount()
    toggle()
    await screen.findByRole('region', { name: 'Connection strings' })
    fireEvent.click(screen.getByRole('button', { name: 'Reveal password in the connection of app' }))
    await waitFor(() => {
      expect(container.textContent).toContain(FAKE_PASSWORD)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Hide connection of app' }))

    toggle()
    await screen.findByRole('region', { name: 'Connection strings' })

    expect(stub.calls.filter((call) => call.operationName === 'AppDatabaseUserConnection')).toHaveLength(2)
    expect(container.textContent).not.toContain(FAKE_PASSWORD)
    expect(container.textContent).toContain(MASK)
  })
})
