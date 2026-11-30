import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import { Provider as UrqlProvider } from 'urql'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { REVEAL_GONE, REVEAL_RATE_LIMITED, REVEAL_UNAVAILABLE } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { ENDPOINT } from '@/api/endpoints'
import { setAccessToken } from '@/api/tokenStore'
import { ConnectionPanel, MASKED_NOTE, NO_PASSWORD_NOTE, REVEALED_NOTE } from '@/components/connection/ConnectionPanel'
import type { ConnectionSource } from '@/connection/describe'

import { connectionInstance, connectionSource, SRV_MONGODB } from '../../helpers/connection'
import { refusedBy, refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'

const URI = `postgresql://app:${FAKE_PASSWORD}@db1.example.test:5432/shop?sslmode=disable`
const MASKED_URI = `postgresql://app:${MASK}@db1.example.test:5432/shop?sslmode=disable`

const revealed = (value: string = FAKE_PASSWORD) => ({ data: { revealSecret: value } })

const mount = (source: ConnectionSource = connectionSource()) => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()

  return render(
    <UrqlProvider value={client}>
      <ConnectionPanel source={source} />
    </UrqlProvider>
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
      expect(screen.getByRole('button', { name: REVEAL })).toHaveTextContent('Reveal password')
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
      expect(screen.getByRole('button', { name: HIDE })).toHaveTextContent('Hide password')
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
        expect(screen.getByRole('button', { name: REVEAL })).toBeDisabled()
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
      expect(screen.getByRole('button', { name: REVEAL })).toBeEnabled()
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
