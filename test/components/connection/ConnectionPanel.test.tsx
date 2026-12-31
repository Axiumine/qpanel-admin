import { MASK } from '@axiumine/qpanel-common/connection/types'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  COPIED,
  COPIED_WITHOUT_PASSWORD,
  COPYING,
  nothingCopied,
  REVEAL_GONE,
  REVEAL_RATE_LIMITED,
  REVEAL_UNAVAILABLE
} from '@/accounts/messages'
import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { ENDPOINT } from '@/api/endpoints'
import { setAccessToken } from '@/api/tokenStore'
import {
  ConnectionPanel,
  MASKED_NOTE,
  NO_PASSWORD_NOTE,
  NODE_CHOICE_HINT,
  REVEALED_NOTE
} from '@/components/connection/ConnectionPanel'
import { IconEye, IconEyeOff } from '@/components/ui/icons'
import { ToastProvider } from '@/components/ui/ToastProvider'
import type { ConnectionSource } from '@/connection/describe'
import { describeConnection } from '@/connection/describe'
import { connectionOutputs } from '@/connection/outputs'
import { ENGINE_TOPOLOGIES, ENGINES } from '@/instances/engines'
import { TOAST_MS } from '@/lib/toasts'

import { stubClipboard } from '../../helpers/clipboard'
import { connectionInstance, connectionNode, connectionSource, SRV_MONGODB } from '../../helpers/connection'
import { refusedBy, refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../../helpers/icons'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'
import { findToast, shownToasts } from '../../helpers/toasts'

const URI = `postgresql://app:${FAKE_PASSWORD}@db1.example.test:5432/shop?sslmode=disable`
const MASKED_URI = `postgresql://app:${MASK}@db1.example.test:5432/shop?sslmode=disable`

const revealed = (value: string = FAKE_PASSWORD) => ({ data: { revealSecret: value } })

const mount = (source: ConnectionSource = connectionSource()) => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()

  return render(
    <UrqlProvider value={client}>
      <ConnectionPanel source={source} />
    </UrqlProvider>,
    { wrapper: ToastProvider }
  )
}

const REVEAL = 'Reveal password in the connection of app'
const HIDE = 'Hide password from the connection of app'

const reveal = () => {
  fireEvent.click(screen.getByRole('button', { name: REVEAL }))
}

const uri = () => within(screen.getByRole('region', { name: 'Connection strings' })).getAllByRole('code')[0]?.textContent

/** Lets React run the effect that starts the hide timer, so that the clock is counted from now. */
const settle = async () => {
  await act(async () => {
    await Promise.resolve()
  })
}

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('ConnectionPanel', () => {
  describe('a credential with a stored password', () => {
    it('shows every output with the mask in place of the password, and asks for nothing', () => {
      const stub = stubGraphQL({})
      const { container } = mount()

      expect(uri()).toBe(MASKED_URI)
      expect(container.textContent).not.toContain(FAKE_PASSWORD)
      expect(screen.getByText(MASKED_NOTE)).toBeInTheDocument()
      expectIconButton(screen.getByRole('button', { name: REVEAL }), 'Reveal password', IconEye)
      expect(screen.queryByRole('button', { name: HIDE })).not.toBeInTheDocument()
      expect(screen.queryByText(NO_PASSWORD_NOTE)).not.toBeInTheDocument()
      expect(stub.calls).toEqual([])
    })

    it('asks the service for the secret of the credential, and builds the outputs again with the password', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      const { container } = mount()

      reveal()

      await waitFor(() => {
        expect(uri()).toBe(URI)
      })
      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({
        operationName: 'RevealSecret',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'sec-1' }
      })
      expect(container.textContent).not.toContain(MASK)
      expect(screen.getByText(REVEALED_NOTE)).toBeInTheDocument()
      expect(screen.queryByText(MASKED_NOTE)).not.toBeInTheDocument()
      expectIconButton(screen.getByRole('button', { name: HIDE }), 'Hide password', IconEyeOff)
      expect(screen.queryByRole('button', { name: REVEAL })).not.toBeInTheDocument()
    })

    it('masks the plain and the SRV connection alike, and puts the password of one request in both', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      mount(connectionSource({ instance: connectionInstance(SRV_MONGODB) }))
      const strings = () =>
        within(screen.getByRole('region', { name: 'Connection strings' }))
          .getAllByRole('code')
          .map((code) => code.textContent.split('@')[0])
      const masked = [`mongodb://app:${MASK}`, `mongodb://app:${MASK}`, `mongodb+srv://app:${MASK}`, `mongodb+srv://app:${MASK}`]
      expect(strings()).toEqual(masked)

      reveal()

      await waitFor(() => {
        expect(strings()).toEqual(masked.map((text) => text.replace(MASK, FAKE_PASSWORD)))
      })
      expect(stub.calls).toHaveLength(1)

      fireEvent.click(screen.getByRole('button', { name: HIDE }))

      expect(strings()).toEqual(masked)
      expect(stub.calls).toHaveLength(1)
    })

    it('says in the note that the password is hidden again after 30 seconds', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()

      reveal()

      expect(
        await screen.findByText('The password is in the outputs, and is hidden again after 30 seconds.')
      ).toBeInTheDocument()
      expect(MASKED_NOTE).toBe('The password is masked in the outputs. Reveal it to put it in them.')
    })

    it('keeps the button off while the request is in flight', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      stubGraphQL({ RevealSecret: { ...revealed(), gate } })
      mount()

      reveal()

      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: REVEAL }))
      })
      release()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })
    })

    it('masks the outputs again when Hide is pressed, and asks for nothing more', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      const { container } = mount()
      reveal()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })

      fireEvent.click(screen.getByRole('button', { name: HIDE }))

      expect(uri()).toBe(MASKED_URI)
      expect(container.textContent).not.toContain(FAKE_PASSWORD)
      expect(screen.getByRole('button', { name: REVEAL })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('masks the outputs again 30 seconds after the reveal, and not much before', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const { container } = mount()
      reveal()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })
      await settle()

      // The clock also moves with real time (the testing library needs it to): the checks keep a margin of ten seconds on each side.
      wait(REVEAL_VISIBLE_MS - 10_000)
      expect(uri()).toBe(URI)

      wait(REVEAL_VISIBLE_MS)
      expect(uri()).toBe(MASKED_URI)
      expect(container.textContent).not.toContain(FAKE_PASSWORD)
      expect(screen.getByRole('button', { name: REVEAL })).toBeInTheDocument()
    })

    it('drops the password and its timer when the panel goes', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const { unmount, container } = mount()
      reveal()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })
      await settle()
      expect(vi.getTimerCount()).toBeGreaterThan(0)

      unmount()

      expect(vi.getTimerCount()).toBe(0)
      expect(container).toBeEmptyDOMElement()
      expect(document.body.textContent).not.toContain(FAKE_PASSWORD)
    })

    it.each([
      ['the rate limit of the service', refusedWithCode('RATE_LIMITED', 'a message of the service'), REVEAL_RATE_LIMITED],
      ['a 429 of the edge', refusedBy(429, 'Too Many Requests'), REVEAL_RATE_LIMITED],
      ['a secret that is gone', refusedWithCode('NOT_FOUND', 'a message of the service'), REVEAL_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'a message of the service'), REVEAL_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, REVEAL_UNAVAILABLE]
    ])('says its own sentence for %s, and keeps the outputs masked', async (_label, reply, sentence) => {
      stubGraphQL({ RevealSecret: reply })
      mount()

      reveal()

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(uri()).toBe(MASKED_URI)
      expectOn(screen.getByRole('button', { name: REVEAL }))
    })

    it('says the rate limit in the words of the brief', async () => {
      stubGraphQL({ RevealSecret: refusedWithCode('RATE_LIMITED', 'x') })
      mount()

      reveal()

      expect(await screen.findByRole('alert')).toHaveTextContent('Too many reveals. Wait a minute.')
    })

    it('leaves no trace of the password: not in a log, the address or the browser storage, and only in the outputs of the page', async () => {
      const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
      stubGraphQL({ RevealSecret: revealed() })
      mount()

      reveal()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })
      for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(FAKE_PASSWORD)
      expect(window.location.href).not.toContain(FAKE_PASSWORD)
      expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(FAKE_PASSWORD)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: HIDE }))

      expect(document.body.innerHTML).not.toContain(FAKE_PASSWORD)
    })

    it('names the buttons after the user, so that two panels can be told apart', () => {
      mount(connectionSource({ user: { username: 'reports', hostPattern: null, authDatabase: null, roles: [] } }))

      expect(screen.getByRole('button', { name: 'Reveal password in the connection of reports' })).toBeInTheDocument()
    })
  })

  describe('copying', () => {
    const copyButton = (label: string) => screen.getByRole('button', { name: `Copy ${label}` })

    /** What the library writes for this source with the password, which is what a Copy button has to put on the clipboard. */
    const usable = (source: ConnectionSource) => connectionOutputs(describeConnection(source), FAKE_PASSWORD) ?? []

    const everySource = [
      ...ENGINES.flatMap((engine) =>
        ENGINE_TOPOLOGIES[engine].map((topology) =>
          connectionSource({
            instance: connectionInstance({ engine, topology, replicaSetName: 'rs0', nodes: [connectionNode()] }),
            database: engine === 'REDIS' ? '0' : 'shop'
          })
        )
      ),
      connectionSource({ instance: connectionInstance(SRV_MONGODB) }),
      connectionSource({ instance: connectionInstance(SRV_MONGODB), database: null })
    ].map((source) => [`${source.instance.engine} ${source.instance.topology} ${String(source.database)}`, source] as const)

    it.each(everySource)(
      'puts the real password on the clipboard with every output that carries it, without showing it: %s',
      async (_label, source) => {
        const outputs = usable(source)
        const secrets = outputs.filter((output) => output.secret)
        const stub = stubGraphQL({ RevealSecret: secrets.map(() => revealed()) })
        const clipboard = stubClipboard()
        const { container } = mount(source)
        expect(secrets.length).toBeGreaterThan(0)

        for (const [index, output] of secrets.entries()) {
          fireEvent.click(copyButton(output.label))

          await waitFor(() => {
            expect(clipboard.written).toHaveLength(index + 1)
          })
          expect(clipboard.written[index]).toBe(output.text)
          expect(clipboard.written[index]).toContain(FAKE_PASSWORD)
          expect(clipboard.written[index]).not.toContain(MASK)
        }

        expect(stub.calls).toHaveLength(secrets.length)
        expect(container.innerHTML).not.toContain(FAKE_PASSWORD)
        expect(container.textContent).toContain(MASK)
        // A Qdrant credential is an API key, and the button says so.
        const reveal = source.instance.engine === 'QDRANT' ? 'Reveal API key in the connection of app' : REVEAL
        expect(screen.getByRole('button', { name: reveal })).toBeInTheDocument()
      }
    )

    it.each(everySource)('has the password in no output that says it carries none: %s', (_label, source) => {
      const masked = connectionOutputs(describeConnection(source), null) ?? []
      const plain = usable(source)

      for (const [index, output] of masked.entries()) {
        expect(plain[index]?.id).toBe(output.id)
        if (!output.secret) expect(plain[index]?.text).toBe(output.text)
        if (output.text.includes(MASK)) expect(output.secret).toBe(true)
      }
    })

    it.each([
      ['with ClipboardItem', true],
      ['without ClipboardItem', false]
    ])('asks once for the secret of the credential and says that it copied, %s', async (_label, items) => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      const stub = stubGraphQL({ RevealSecret: { ...revealed(), gate } })
      const clipboard = stubClipboard({ items })
      mount()

      fireEvent.click(copyButton('Connection string'))

      // The write is asked of the browser inside the click, where it is allowed.
      expect(clipboard.write).toHaveBeenCalledTimes(items ? 1 : 0)
      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])
      expect(clipboard.written).toEqual([])

      release()
      await findToast(COPIED)
      expect(clipboard.written).toEqual([URI])
      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({
        operationName: 'RevealSecret',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'sec-1' }
      })
      expect(uri()).toBe(MASKED_URI)
      // Once the toast has gone nothing is counting: a copy starts no timer of its own, such as the one that hides a revealed password.
      await act(() => vi.advanceTimersByTimeAsync(TOAST_MS.notice + 1_000))
      expect(vi.getTimerCount()).toBe(0)
    })

    it('copies what is shown once the password is revealed, and asks for nothing more', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      const clipboard = stubClipboard()
      mount()
      reveal()
      await waitFor(() => {
        expect(uri()).toBe(URI)
      })

      fireEvent.click(copyButton('Connection string'))

      await findToast(COPIED)
      expect(clipboard.writeText).toHaveBeenCalledExactlyOnceWith(URI)
      expect(clipboard.write).not.toHaveBeenCalled()
      expect(stub.calls).toHaveLength(1)
    })

    describe.each([
      ['with ClipboardItem', true],
      ['without ClipboardItem', false]
    ])('when the password cannot be had, %s', (_browser, items) => {
      it.each([
        ['the rate limit of the service', refusedWithCode('RATE_LIMITED', 'a message of the service'), REVEAL_RATE_LIMITED],
        ['a 429 of the edge', refusedBy(429, 'Too Many Requests'), REVEAL_RATE_LIMITED],
        ['a secret that is gone', refusedWithCode('NOT_FOUND', 'a message of the service'), REVEAL_GONE],
        ['any other refusal', refusedWithCode('INTERNAL', 'a message of the service'), REVEAL_UNAVAILABLE],
        ['a service that cannot be reached', { networkError: 'offline' }, REVEAL_UNAVAILABLE]
      ])('copies nothing, not the masked text either, and says so for %s', async (_label, reply, sentence) => {
        stubGraphQL({ RevealSecret: reply })
        const clipboard = stubClipboard({ items })
        mount()

        fireEvent.click(copyButton('Connection string'))

        await findToast(nothingCopied(sentence), 'error')
        expect(clipboard.written).toEqual([])
        expect(clipboard.writeText).not.toHaveBeenCalled()
        expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
        expect(uri()).toBe(MASKED_URI)
      })
    })

    it('copies the output pressed last, and nothing late of the one pressed before it', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      const stub = stubGraphQL({ RevealSecret: [{ ...revealed(), gate }, revealed()] })
      const clipboard = stubClipboard()
      mount()

      fireEvent.click(copyButton('Connection string'))
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1)
      })
      fireEvent.click(copyButton('psql'))
      await findToast(COPIED)
      release()
      await act(() => vi.advanceTimersByTimeAsync(100))

      expect(clipboard.written).toHaveLength(1)
      expect(clipboard.written[0]).toContain('psql')
      expect(clipboard.written[0]).toContain(FAKE_PASSWORD)
      expect(shownToasts()).toStrictEqual([[COPIED, 'notice']])
    })

    it('writes nothing once the panel is gone', async () => {
      let release: () => void = () => undefined
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      const stub = stubGraphQL({ RevealSecret: { ...revealed(), gate } })
      const clipboard = stubClipboard()
      const { unmount } = mount()
      fireEvent.click(copyButton('Connection string'))
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1)
      })

      unmount()
      release()
      await act(() => vi.advanceTimersByTimeAsync(100))

      expect(clipboard.written).toEqual([])
    })

    it('leaves no trace of the password it copied: not on the page, in a log, the address or the browser storage', async () => {
      const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
      stubGraphQL({ RevealSecret: revealed() })
      stubClipboard()
      mount()

      fireEvent.click(copyButton('Connection string'))
      await findToast(COPIED)

      for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(FAKE_PASSWORD)
      expect(window.location.href).not.toContain(FAKE_PASSWORD)
      expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(FAKE_PASSWORD)
      expect(document.body.innerHTML).not.toContain(FAKE_PASSWORD)
    })

    it('copies the mask of a credential with no stored password, says to replace it, and asks for nothing', async () => {
      const stub = stubGraphQL({})
      const clipboard = stubClipboard()
      mount(connectionSource({ secretId: null }))

      fireEvent.click(copyButton('Connection string'))

      await findToast(COPIED_WITHOUT_PASSWORD)
      expect(clipboard.written).toEqual([MASKED_URI])
      expect(stub.calls).toEqual([])
    })
  })

  describe('a credential with no stored password', () => {
    it('says so, shows the outputs with the mask, and offers no reveal', () => {
      const stub = stubGraphQL({})
      mount(connectionSource({ secretId: null }))

      expect(screen.getByText(NO_PASSWORD_NOTE)).toBeInTheDocument()
      expect(NO_PASSWORD_NOTE).toBe('No password is stored: the outputs carry a placeholder where it goes.')
      expect(uri()).toBe(MASKED_URI)
      expect(screen.queryByRole('button', { name: /password/i })).not.toBeInTheDocument()
      expect(screen.queryByText(MASKED_NOTE)).not.toBeInTheDocument()
      expect(stub.calls).toEqual([])
    })

    it('says its sentence', () => {
      expect(NO_PASSWORD_NOTE).toBe('No password is stored: the outputs carry a placeholder where it goes.')
    })
  })
})

describe('the choice of the nodes named', () => {
  const nodes = [
    connectionNode({ nodeRole: 'standby' }),
    connectionNode({ host: 'db2.example.test', position: 1, nodeRole: 'primary' })
  ]
  const replicated = (secretId: string | null = 'sec-1') =>
    connectionSource({ instance: connectionInstance({ topology: 'REPLICA_SET', nodes }), secretId })

  const choice = () => screen.getByRole('combobox', { name: 'Nodes named for app' })
  const choose = (value: string) => {
    fireEvent.change(choice(), { target: { value } })
  }

  it.each([
    ['a stored password', 'sec-1'],
    ['no stored password', null]
  ])('starts with the first node and can go by role, with %s', (_label, secretId) => {
    mount(replicated(secretId))

    expect(choice()).toHaveValue('first')
    expect(choice()).toHaveAccessibleDescription(NODE_CHOICE_HINT)
    expect(
      within(choice())
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toStrictEqual(['First node', 'By role'])
    expect(uri()).toContain('@db1.example.test:5432')

    choose('by_role')

    expect(choice()).toHaveValue('by_role')
    expect(uri()).toMatch(/^[^,]*@db2\.example\.test:5432/)

    choose('first')

    expect(uri()).toContain('@db1.example.test:5432')
  })

  it('keeps a revealed password while the choice changes', async () => {
    stubGraphQL({ RevealSecret: revealed() })
    mount(replicated())
    reveal()
    await waitFor(() => {
      expect(uri()).toContain(FAKE_PASSWORD)
    })

    choose('by_role')

    expect(uri()).toContain(`${FAKE_PASSWORD}@db2.example.test`)
  })

  it('is not offered for an instance with one node', () => {
    mount()

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('says its hint', () => {
    expect(NODE_CHOICE_HINT).toBe('By role puts the node that takes writes first, and never names a witness or an arbiter.')
  })
})
