import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { COPY_UNAVAILABLE, REVEAL_GONE, REVEAL_RATE_LIMITED, REVEAL_UNAVAILABLE } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { ENDPOINT } from '@/api/endpoints'
import { setAccessToken } from '@/api/tokenStore'
import { RevealPassword } from '@/components/instances/RevealPassword'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'

import { refusedBy, refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { expectIconButton } from '../../helpers/icons'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'

const revealed = (value: string = FAKE_PASSWORD) => ({ data: { revealSecret: value } })

const mount = () => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()

  return render(
    <UrqlProvider value={client}>
      <RevealPassword secretId="sec-1" username="app" />
    </UrqlProvider>
  )
}

const reveal = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Reveal password of app' }))
}

/** Lets React run the effect that starts the hide timer, so that the clock is counted from now. */
const settle = async () => {
  await act(async () => {
    await Promise.resolve()
  })
}

/** Moves the clock, inside `act`, so that React renders what the timers did. */
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

const stubClipboard = (writeText: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('RevealPassword', () => {
  it('offers only the Reveal button, and asks for nothing until it is pressed', () => {
    const stub = stubGraphQL({})
    mount()

    expectIconButton(screen.getByRole('button', { name: 'Reveal password of app' }), 'Reveal password', IconEye)
    expect(screen.queryByRole('button', { name: /Copy|Hide/ })).not.toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })

  it('asks the service for the secret of the account, shows the value, and offers Copy and Hide', async () => {
    const stub = stubGraphQL({ RevealSecret: revealed() })
    mount()

    reveal()

    expect(await screen.findByText(FAKE_PASSWORD)).toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'RevealSecret',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'sec-1' }
    })
    expectIconButton(screen.getByRole('button', { name: 'Copy password of app' }), 'Copy password', IconCopy)
    expectIconButton(screen.getByRole('button', { name: 'Hide password of app' }), 'Hide password', IconEyeOff)
    expect(screen.queryByRole('button', { name: 'Reveal password of app' })).not.toBeInTheDocument()
    expect(screen.getByText('Hidden again after 30 seconds.')).toBeInTheDocument()
  })

  it('shows the value as text and never in a field', async () => {
    stubGraphQL({ RevealSecret: revealed() })
    mount()

    reveal()
    await screen.findByText(FAKE_PASSWORD)

    expect(screen.queryByDisplayValue(FAKE_PASSWORD)).not.toBeInTheDocument()
    expect(screen.getByText(FAKE_PASSWORD).tagName).toBe('CODE')
  })

  it('keeps the button off while the request is in flight, and clears an earlier problem when it starts', async () => {
    let release: () => void = () => undefined
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    stubGraphQL({ RevealSecret: [refusedWithCode('INTERNAL', 'x'), { ...revealed(), gate }] })
    mount()

    reveal()
    await screen.findByRole('alert')
    reveal()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Reveal password of app' })).toBeDisabled()
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    release()
    expect(await screen.findByText(FAKE_PASSWORD)).toBeInTheDocument()
  })

  it.each([
    ['the rate limit of the service', refusedWithCode('RATE_LIMITED', 'a message of the service'), REVEAL_RATE_LIMITED],
    ['a 429 of the edge', refusedBy(429, 'Too Many Requests'), REVEAL_RATE_LIMITED],
    ['a secret that is gone', refusedWithCode('NOT_FOUND', 'a message of the service'), REVEAL_GONE],
    ['any other refusal', refusedWithCode('INTERNAL', 'a message of the service'), REVEAL_UNAVAILABLE],
    ['a service that cannot be reached', { networkError: 'offline' }, REVEAL_UNAVAILABLE]
  ])('says its own sentence for %s, and shows no value', async (_label, reply, sentence) => {
    stubGraphQL({ RevealSecret: reply })
    mount()

    reveal()

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Copy|Hide/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reveal password of app' })).toBeEnabled()
  })

  it('says the rate limit in the words of the brief', async () => {
    stubGraphQL({ RevealSecret: refusedWithCode('RATE_LIMITED', 'x') })
    mount()

    reveal()

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many reveals. Wait a minute.')
  })

  describe('hiding', () => {
    it('hides the value when Hide is pressed, and asks for nothing more', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Hide password of app' }))

      expect(screen.queryByText(FAKE_PASSWORD)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reveal password of app' })).toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('hides the value 30 seconds after it was shown, and not much before', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)
      await settle()

      // The clock also moves with real time (the testing library needs it to), so a starved worker moves it too: the checks keep a
      // margin of ten seconds on each side.
      wait(REVEAL_VISIBLE_MS - 10_000)
      expect(screen.getByText(FAKE_PASSWORD)).toBeInTheDocument()

      wait(REVEAL_VISIBLE_MS)
      expect(screen.queryByText(FAKE_PASSWORD)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reveal password of app' })).toBeInTheDocument()
      expect(REVEAL_VISIBLE_MS).toBe(30_000)
    })

    it('counts the 30 seconds again for a value shown again', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)
      fireEvent.click(screen.getByRole('button', { name: 'Hide password of app' }))

      reveal()
      await screen.findByText(FAKE_PASSWORD)
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)
      expect(screen.getByText(FAKE_PASSWORD)).toBeInTheDocument()

      wait(REVEAL_VISIBLE_MS)
      expect(screen.queryByText(FAKE_PASSWORD)).not.toBeInTheDocument()
    })

    it('keeps counting the 30 seconds when the component draws again, such as after a copy', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      stubClipboard(() => Promise.resolve())
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)

      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))
      await screen.findByText('Copied.')
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)

      expect(screen.queryByText(FAKE_PASSWORD)).not.toBeInTheDocument()
    })

    it('drops the value and its timer when the component goes', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const { unmount, container } = mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)
      // The effect that starts the hide timer may run a moment after the value is drawn: without this the next check could pass on a
      // timer that was never started.
      await settle()
      expect(vi.getTimerCount()).toBeGreaterThan(0)

      unmount()

      expect(vi.getTimerCount()).toBe(0)
      expect(container).toBeEmptyDOMElement()
      expect(document.body.textContent).not.toContain(FAKE_PASSWORD)
    })

    it('clears the note about copying together with the value', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      stubClipboard(() => Promise.resolve())
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)
      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))
      await screen.findByText('Copied.')

      await settle()
      wait(REVEAL_VISIBLE_MS + 1000)

      expect(screen.queryByText('Copied.')).not.toBeInTheDocument()

      reveal()
      await screen.findByText(FAKE_PASSWORD)
      expect(screen.queryByText('Copied.')).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))
      await screen.findByText('Copied.')
      fireEvent.click(screen.getByRole('button', { name: 'Hide password of app' }))
      expect(screen.queryByText('Copied.')).not.toBeInTheDocument()
    })
  })

  describe('copying', () => {
    it('writes the value to the clipboard and says so', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const writeText = vi.fn(() => Promise.resolve())
      stubClipboard(writeText)
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))

      expect(await screen.findByRole('status')).toHaveTextContent('Copied.')
      expect(writeText).toHaveBeenCalledExactlyOnceWith(FAKE_PASSWORD)
      expect(screen.getByText(FAKE_PASSWORD)).toBeInTheDocument()
    })

    it('says a fixed sentence when the clipboard refuses, and keeps the value', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      stubClipboard(() => Promise.reject(new Error(`refused for ${FAKE_PASSWORD}`)))
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))

      expect(await screen.findByRole('status')).toHaveTextContent(COPY_UNAVAILABLE)
      expect(screen.getByRole('status').textContent).not.toContain('refused')
    })

    it('says the same sentence when the browser has no clipboard', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()
      reveal()
      await screen.findByText(FAKE_PASSWORD)

      fireEvent.click(screen.getByRole('button', { name: 'Copy password of app' }))

      expect(await screen.findByRole('status')).toHaveTextContent(COPY_UNAVAILABLE)
    })
  })

  it('leaves no trace of the value: not in a log, the address or the browser storage', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
    stubGraphQL({ RevealSecret: revealed() })
    mount()

    reveal()
    await screen.findByText(FAKE_PASSWORD)
    fireEvent.click(screen.getByRole('button', { name: 'Hide password of app' }))

    for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(FAKE_PASSWORD)
    expect(window.location.href).not.toContain(FAKE_PASSWORD)
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(FAKE_PASSWORD)
    expect(document.body.innerHTML).not.toContain(FAKE_PASSWORD)
  })
})
