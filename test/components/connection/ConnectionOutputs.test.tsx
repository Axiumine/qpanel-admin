import { MASK } from '@axiumine/qpanel-common/connection/types'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { COPIED, COPIED_WITHOUT_PASSWORD, COPY_UNAVAILABLE, nothingCopied } from '@/accounts/messages'
import type { SecretAnswer } from '@/accounts/useSecretReveal'
import { ConnectionOutputs } from '@/components/connection/ConnectionOutputs'
import { IconCopy } from '@/components/ui/icons'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { describeConnection } from '@/connection/describe'
import { CONNECTION_UNWRITABLE } from '@/databases/messages'

import { connectionInstance, connectionNode, connectionSource, MONGODB, SRV_MONGODB } from '../../helpers/connection'
import { expectIconButton } from '../../helpers/icons'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { findToast, notToasts, shownToasts } from '../../helpers/toasts'

const mount = (
  source = connectionSource(),
  password: string | null = null,
  readPassword: (() => Promise<SecretAnswer>) | null = null
) =>
  render(<ConnectionOutputs description={describeConnection(source)} password={password} readPassword={readPassword} />, {
    wrapper: ToastProvider
  })

const mongo = () => connectionSource({ instance: connectionInstance(MONGODB) })

const stubClipboard = (writeText: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('ConnectionOutputs', () => {
  it('groups the outputs by kind, in a fixed order, each group with its title', () => {
    mount(mongo())

    const groups = screen.getAllByRole('region', { name: notToasts })

    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
      'Connection strings',
      'Commands',
      'Environment variables',
      'Code',
      'Create script'
    ])
    expect(groups.map((group) => group.querySelector('p')?.textContent)).toEqual([
      'Connection strings',
      'Commands',
      'Environment variables',
      'Code',
      'Create script'
    ])
  })

  it('puts each output under the group of its kind, with its label, its text and a Copy button named after it', () => {
    mount(mongo())

    const uris = within(screen.getByRole('region', { name: 'Connection strings' }))
    expect(uris.getByText('Connection string')).toBeInTheDocument()
    expect(uris.getByText('MongoDB Compass connection string')).toBeInTheDocument()
    expectIconButton(uris.getByRole('button', { name: 'Copy Connection string' }), 'Copy Connection string', IconCopy, 'bare')
    expect(uris.getAllByRole('button')).toHaveLength(2)

    const commands = within(screen.getByRole('region', { name: 'Commands' }))
    expect(commands.getByText('mongosh, with the connection string')).toBeInTheDocument()
    expect(commands.getByText('mongosh, asking for the password')).toBeInTheDocument()

    expect(within(screen.getByRole('region', { name: 'Code' })).getAllByRole('button')).toHaveLength(2)
    expect(within(screen.getByRole('region', { name: 'Environment variables' })).getAllByRole('button')).toHaveLength(2)
    expect(within(screen.getByRole('region', { name: 'Create script' })).getAllByRole('button')).toHaveLength(1)
  })

  it('shows each text in a block of its own', () => {
    const { container } = mount()

    const blocks = [...container.querySelectorAll('pre > code')]

    expect(blocks).toHaveLength(8)
    expect(blocks[0]?.textContent).toBe(`postgresql://app:${MASK}@db1.example.test:5432/shop?sslmode=disable`)
  })

  it('puts the copy button of each output inside the box of its text, beside it', () => {
    const { container } = mount()

    const blocks = [...container.querySelectorAll('pre')]

    expect(blocks).toHaveLength(8)
    for (const block of blocks) {
      const box = block.parentElement

      // The box holds the text and its one button, and draws the border around both.
      expect(box).toHaveClass('flex', 'rounded-box', 'border')
      expect([...box!.children].map((child) => child.tagName)).toEqual(['PRE', 'BUTTON'])
      expect(block).toHaveClass('min-w-0', 'flex-1', 'break-all')
      expect(block).toHaveAttribute('translate', 'no')
    }
  })

  it('leaves out a group the engine has no output of', () => {
    mount(
      connectionSource({
        instance: connectionInstance({ engine: 'REDIS', nodes: [connectionNode({ host: 'r1.example.test', port: 6379 })] }),
        database: '3'
      })
    )

    expect(screen.getAllByRole('region', { name: notToasts }).map((group) => group.getAttribute('aria-label'))).toEqual([
      'Connection strings',
      'Commands',
      'Code',
      'Create script'
    ])
    expect(screen.queryByRole('region', { name: 'Environment variables' })).not.toBeInTheDocument()
  })

  it('writes the mask where the password goes while there is none, and never a part of one', () => {
    const { container } = mount()

    expect(container.textContent).toContain(MASK)
    expect(container.textContent).not.toContain(FAKE_PASSWORD)
  })

  it('writes the password where it goes once it is given, and the mask nowhere it is in', () => {
    const { container } = mount(connectionSource(), FAKE_PASSWORD)

    expect(container.querySelector('pre > code')?.textContent).toBe(
      `postgresql://app:${FAKE_PASSWORD}@db1.example.test:5432/shop?sslmode=disable`
    )
    expect(container.textContent).toContain(FAKE_PASSWORD)
    expect(container.textContent).not.toContain(MASK)
  })

  it('builds the outputs again when the password goes, and keeps nothing of it', () => {
    const { container, rerender } = mount(connectionSource(), FAKE_PASSWORD)

    rerender(<ConnectionOutputs description={describeConnection(connectionSource())} password={null} readPassword={null} />)

    expect(container.textContent).not.toContain(FAKE_PASSWORD)
    expect(container.textContent).toContain(MASK)
  })

  it('says one fixed sentence and shows no output when the library cannot write them, and names nothing', () => {
    const { container } = mount(
      connectionSource({
        instance: connectionInstance({ nodes: [] }),
        user: { username: 'app-user-name', hostPattern: null, authDatabase: null, roles: [] }
      })
    )

    expect(screen.getByRole('alert')).toHaveTextContent(CONNECTION_UNWRITABLE)
    expect(screen.queryByRole('region', { name: notToasts })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: (name) => name !== 'Close notification' })).not.toBeInTheDocument()
    expect(container.textContent).not.toContain('app-user-name')
    expect(container.textContent).not.toContain('no nodes')
  })

  // The panel passes what the service stores to the library as it is: these are what the admin gets back for it.
  describe('what the library makes of the saved instance', () => {
    const script = () => screen.getByRole('region', { name: 'Create script' }).textContent

    const mysqlGrant = (params: Record<string, boolean>) =>
      connectionSource({
        instance: connectionInstance({
          engine: 'MYSQL',
          params,
          nodes: [connectionNode({ port: 3306 })]
        }),
        database: 'client_1',
        user: { username: 'app', hostPattern: null, authDatabase: null, roles: ['SELECT'] }
      })

    it('writes the outputs of an IPv6 node, the address in brackets where a port follows it', () => {
      mount(connectionSource({ instance: connectionInstance({ nodes: [connectionNode({ host: '2001:db8::5' })] }) }))

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Connection strings' }).textContent).toContain(
        `postgresql://app:${MASK}@[2001:db8::5]:5432/shop?sslmode=disable`
      )
    })

    it('grants on the one MySQL database named, whose underscore a GRANT would read as a wildcard', () => {
      mount(mysqlGrant({}))

      expect(script()).toContain('GRANT SELECT ON `client\\_1`.*')
    })

    it('writes the name as it is for a server whose parameters say that it runs with partial revokes', () => {
      mount(mysqlGrant({ partialRevokes: true }))

      expect(script()).toContain('GRANT SELECT ON `client_1`.*')
    })
  })

  describe('an instance with an SRV host', () => {
    const srv = () => connectionSource({ instance: connectionInstance(SRV_MONGODB) })

    const labels = (group: string) =>
      within(screen.getByRole('region', { name: group }))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'))

    it('shows in each group the connection through the nodes first, then the SRV one, titled as such', () => {
      const error = vi.spyOn(console, 'error')
      mount(srv())

      expect(labels('Connection strings')).toEqual([
        'Copy Connection string',
        'Copy MongoDB Compass connection string',
        'Copy Connection string (SRV)',
        'Copy MongoDB Compass connection string (SRV)'
      ])
      expect(labels('Commands')).toEqual([
        'Copy mongosh, with the connection string',
        'Copy mongosh, asking for the password',
        'Copy mongosh, with the connection string (SRV)'
      ])
      expect(labels('Environment variables')).toHaveLength(4)
      expect(labels('Code')).toHaveLength(4)
      expect(labels('Create script')).toEqual(['Copy Create script (mongosh)'])
      expect(screen.getByText('Connection string (SRV)')).toBeInTheDocument()
      // React says on the console that two children have the same key.
      expect(error).not.toHaveBeenCalled()
    })

    it('copies the one that was pressed', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount(srv(), FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string (SRV)' }))

      await findToast(COPIED)
      expect(writeText).toHaveBeenCalledExactlyOnceWith(
        `mongodb+srv://app:${FAKE_PASSWORD}@cluster0.example.test/shop?replicaSet=rs0&authSource=shop&tls=false`
      )
    })
  })

  describe('copying', () => {
    it('puts the text of that output on the clipboard, as it is shown, and says so', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount(connectionSource(), FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(COPIED)
      expect(writeText).toHaveBeenCalledExactlyOnceWith(
        `postgresql://app:${FAKE_PASSWORD}@db1.example.test:5432/shop?sslmode=disable`
      )
    })

    it('copies the output that was pressed, not the first', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount()
      const command = within(screen.getByRole('region', { name: 'Commands' })).getByText(/^PGPASSWORD=/).textContent

      fireEvent.click(screen.getByRole('button', { name: 'Copy psql' }))

      await findToast(COPIED_WITHOUT_PASSWORD)
      expect(command).toContain('psql')
      expect(writeText).toHaveBeenCalledExactlyOnceWith(command)
    })

    it('copies the mask where no password is saved, and says to replace it', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount()

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(COPIED_WITHOUT_PASSWORD)
      expect(writeText).toHaveBeenCalledExactlyOnceWith(`postgresql://app:${MASK}@db1.example.test:5432/shop?sslmode=disable`)
    })

    it('says only that it copied an output no password goes in, where none is saved', async () => {
      stubClipboard(() => Promise.resolve())
      mount(mongo())

      fireEvent.click(screen.getByRole('button', { name: 'Copy mongosh, asking for the password' }))

      await findToast(COPIED)
    })

    it('copies what is shown while the password is revealed, and asks for nothing', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      const read = vi.fn<() => Promise<SecretAnswer>>()
      mount(connectionSource(), FAKE_PASSWORD, read)

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(COPIED)
      expect(writeText).toHaveBeenCalledExactlyOnceWith(
        `postgresql://app:${FAKE_PASSWORD}@db1.example.test:5432/shop?sslmode=disable`
      )
      expect(read).not.toHaveBeenCalled()
    })

    it('asks for nothing to copy an output no password goes in', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      const read = vi.fn<() => Promise<SecretAnswer>>()
      mount(mongo(), null, read)
      const flags = screen.getByText(/^mongosh --host/).textContent

      fireEvent.click(screen.getByRole('button', { name: 'Copy mongosh, asking for the password' }))

      await findToast(COPIED)
      expect(writeText).toHaveBeenCalledExactlyOnceWith(flags)
      expect(read).not.toHaveBeenCalled()
    })

    it('copies nothing, and says so, when the library cannot write the password it was given', async () => {
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount(connectionSource(), null, () => Promise.resolve({ value: 'a\u0000b' }))

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(nothingCopied(CONNECTION_UNWRITABLE), 'error')
      expect(writeText).not.toHaveBeenCalled()
    })

    it('says a fixed sentence when the clipboard refuses, and names nothing of what it was given', async () => {
      stubClipboard(() => Promise.reject(new Error(`refused for ${FAKE_PASSWORD}`)))
      mount(connectionSource(), FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(COPY_UNAVAILABLE, 'error')
      expect(document.body.textContent).not.toContain('refused')
    })

    it('says the same sentence when the browser has no clipboard', async () => {
      mount()

      fireEvent.click(screen.getByRole('button', { name: 'Copy Connection string' }))

      await findToast(COPY_UNAVAILABLE, 'error')
    })

    it('says nothing before the first copy', () => {
      mount()

      expect(shownToasts()).toStrictEqual([])
    })
  })
})
