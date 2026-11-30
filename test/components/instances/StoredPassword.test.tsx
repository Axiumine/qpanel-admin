import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import { Provider as UrqlProvider } from 'urql'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  COPY_UNAVAILABLE,
  COPYING,
  nothingCopied,
  PASSWORD_COPIED,
  REVEAL_GONE,
  REVEAL_RATE_LIMITED,
  REVEAL_UNAVAILABLE
} from '@/accounts/messages'
import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { ENDPOINT } from '@/api/endpoints'
import { setAccessToken } from '@/api/tokenStore'
import { StoredPassword } from '@/components/instances/StoredPassword'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { stubClipboard } from '../../helpers/clipboard'
import { refusedBy, refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../../helpers/icons'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'
import { findToast, shownToasts } from '../../helpers/toasts'

const revealed = (value: string = FAKE_PASSWORD) => ({ data: { revealSecret: value } })

const mount = (secretId: string | null = 'sec-1') => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()
  const element = (id: string | null) => (
    <UrqlProvider value={client}>
      <StoredPassword secretId={id} owner="app" />
    </UrqlProvider>
  )
  const view = render(element(secretId), { wrapper: ToastProvider })

  return { ...view, use: (id: string | null) => view.rerender(element(id)) }
}

const line = () => screen.getByRole('group', { name: 'Password of app' })

/** The look of the text of a password: what makes it grow with its length, then wrap, and keep every character in sight. */
const TEXT_CLASS = 'mr-1 w-max max-w-[max(8rem,calc(100cqw-44rem))] font-mono break-all whitespace-pre-wrap'

/** What the line says: the mask, the password once it is revealed, or that there is none. */
const written = () => line().querySelector('span')?.textContent

/** Every attribute of the page, as one text: where a password must never be. */
const attributes = () =>
  [...document.querySelectorAll('*')]
    .flatMap((element) => [...element.attributes].map((attribute) => attribute.value))
    .join('\n')

/** How many times the page writes the password. */
const timesWritten = () => document.body.textContent.split(FAKE_PASSWORD).length - 1

const button = (name: string) => screen.getByRole('button', { name })

const show = () => {
  fireEvent.click(button('Show password of app'))
}

const copy = () => {
  fireEvent.click(button('Copy password of app'))
}

/** Waits for the line to write the revealed password. */
const shown = async () => {
  await waitFor(() => {
    expect(written()).toBe(FAKE_PASSWORD)
  })
}

/** A request held open by the test: the answer is sent once `release` is called. */
const hold = () => {
  let release: () => void = () => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })

  return { gate, release }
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

const REFUSALS = [
  ['the rate limit of the service', refusedWithCode('RATE_LIMITED', 'a message of the service'), REVEAL_RATE_LIMITED],
  ['a 429 of the edge', refusedBy(429, 'Too Many Requests'), REVEAL_RATE_LIMITED],
  ['a secret that is gone', refusedWithCode('NOT_FOUND', 'a message of the service'), REVEAL_GONE],
  ['any other refusal', refusedWithCode('INTERNAL', 'a message of the service'), REVEAL_UNAVAILABLE],
  ['a service that cannot be reached', { networkError: 'offline' }, REVEAL_UNAVAILABLE]
] as const

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('StoredPassword', () => {
  describe('a stored password', () => {
    it('is text with the mask, never a field, with an eye and a copy button beside it, and asks for nothing', () => {
      const stub = stubGraphQL({})
      const { container } = mount()

      expect(written()).toBe(MASK)
      expect(container.querySelector('input, textarea')).toBeNull()
      // As wide as it is, up to the room a password may take of its table, with its spaces as they are; nothing cuts or hides it.
      expect(screen.getByText(MASK)).toHaveAttribute('class', TEXT_CLASS)
      expect(screen.getByText(MASK)).not.toHaveAttribute('title')
      expect(screen.getByText(MASK)).toHaveAttribute('translate', 'no')
      expect(line()).not.toHaveAccessibleDescription()
      expect(line()).not.toHaveAttribute('aria-describedby')
      expect([...line().children].map((child) => child.tagName)).toEqual(['SPAN', 'BUTTON', 'BUTTON'])
      expectIconButton(button('Show password of app'), 'Show password', IconEye, 'bare')
      expectIconButton(button('Copy password of app'), 'Copy password', IconCopy, 'bare')
      expectOn(button('Show password of app'))
      expectOn(button('Copy password of app'))
      expect(stub.calls).toEqual([])
      expect(container).toMatchSnapshot()
    })

    it('writes the password in the line when the eye is pressed, once, and in no attribute of the page', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      const { container } = mount()

      show()
      await shown()

      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({
        operationName: 'RevealSecret',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'sec-1' }
      })
      expect(timesWritten()).toBe(1)
      expect(attributes()).not.toContain(FAKE_PASSWORD)
      expect(screen.getByText(FAKE_PASSWORD)).toHaveAttribute('translate', 'no')
      expectIconButton(button('Hide password of app'), 'Hide password', IconEyeOff, 'bare')
      expect(screen.queryByRole('button', { name: 'Show password of app' })).not.toBeInTheDocument()
      expect(line()).toHaveAccessibleDescription('Hidden again after 30 seconds.')
      // Said without a line of its own: to a screen reader, and by the tooltip of the text.
      expect(screen.getByText('Hidden again after 30 seconds.')).toHaveClass('sr-only')
      expect(screen.getByText(FAKE_PASSWORD)).toHaveAttribute('title', 'Hidden again after 30 seconds.')
      expect(container).toMatchSnapshot()
    })

    it('writes a long password whole, however long it is: it goes on in the lines below, and none of it is cut', async () => {
      const long = [FAKE_PASSWORD, FAKE_PASSWORD, FAKE_PASSWORD, FAKE_PASSWORD].join('  ')
      stubGraphQL({ RevealSecret: revealed(long) })
      mount()

      show()

      await waitFor(() => {
        expect(written()).toBe(long)
      })
      expect(line().querySelector('span')).toHaveAttribute('class', TEXT_CLASS)
    })

    it('keeps the eye off while the request is in flight, and clears an earlier problem when it starts', async () => {
      const { gate, release } = hold()
      stubGraphQL({ RevealSecret: [refusedWithCode('INTERNAL', 'x'), { ...revealed(), gate }] })
      mount()

      show()
      await screen.findByRole('alert')
      show()

      await waitFor(() => {
        expectOff(button('Show password of app'))
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      release()
      await shown()
      expectOn(button('Hide password of app'))
    })

    it.each(REFUSALS)('says its own sentence under the line for %s, and keeps the mask', async (_label, reply, sentence) => {
      stubGraphQL({ RevealSecret: reply })
      mount()

      show()

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(written()).toBe(MASK)
      expectOn(button('Show password of app'))
      expect(shownToasts()).toStrictEqual([])
    })

    it('says the rate limit in the words of the brief', async () => {
      stubGraphQL({ RevealSecret: refusedWithCode('RATE_LIMITED', 'x') })
      mount()

      show()

      expect(await screen.findByRole('alert')).toHaveTextContent('Too many reveals. Wait a minute.')
    })

    it('is another line, masked, when it is given another secret', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const { use } = mount()
      show()
      await shown()

      use('sec-2')

      expect(written()).toBe(MASK)
      expect(button('Show password of app')).toBeInTheDocument()
    })
  })

  describe('hiding', () => {
    it('masks the password again when the eye is pressed again, and asks for nothing more', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      mount()
      show()
      await shown()

      fireEvent.click(button('Hide password of app'))

      expect(written()).toBe(MASK)
      expect(button('Show password of app')).toBeInTheDocument()
      expect(screen.queryByText('Hidden again after 30 seconds.')).not.toBeInTheDocument()
      expect(stub.calls).toHaveLength(1)
    })

    it('masks the password 30 seconds after it was shown, and not much before', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()
      show()
      await shown()
      await settle()

      // The clock also moves with real time (the testing library needs it to), so a starved worker moves it too: the checks keep a
      // margin of ten seconds on each side.
      wait(REVEAL_VISIBLE_MS - 10_000)
      expect(written()).toBe(FAKE_PASSWORD)

      wait(REVEAL_VISIBLE_MS)
      expect(written()).toBe(MASK)
      expect(button('Show password of app')).toBeInTheDocument()
      expect(REVEAL_VISIBLE_MS).toBe(30_000)
    })

    it('counts the 30 seconds again for a password shown again', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      mount()
      show()
      await shown()
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)
      fireEvent.click(button('Hide password of app'))

      show()
      await shown()
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)
      expect(written()).toBe(FAKE_PASSWORD)

      wait(REVEAL_VISIBLE_MS)
      expect(written()).toBe(MASK)
    })

    it('keeps counting the 30 seconds when the line draws again, such as after a copy', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      stubClipboard()
      mount()
      show()
      await shown()
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)

      copy()
      await findToast(PASSWORD_COPIED)
      await settle()
      wait(REVEAL_VISIBLE_MS - 10_000)

      expect(written()).toBe(MASK)
    })

    it('drops the password and its timer when the component goes', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const { unmount, container } = mount()
      show()
      await shown()
      // The effect that starts the hide timer may run a moment after the value is drawn: without this the next check could pass on a
      // timer that was never started.
      await settle()
      expect(vi.getTimerCount()).toBeGreaterThan(0)
      const element = line()

      unmount()

      expect(vi.getTimerCount()).toBe(0)
      expect(container).toBeEmptyDOMElement()
      expect(element).not.toBeInTheDocument()
    })
  })

  describe('copying', () => {
    it.each([
      ['with ClipboardItem', true],
      ['without ClipboardItem', false]
    ])('copies a masked password without showing it, asking for it once, %s', async (_label, items) => {
      const { gate, release } = hold()
      const stub = stubGraphQL({ RevealSecret: { ...revealed(), gate } })
      const clipboard = stubClipboard({ items })
      mount()

      copy()

      // The write is asked of the browser inside the click, where it is allowed.
      expect(clipboard.write).toHaveBeenCalledTimes(items ? 1 : 0)
      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])
      release()
      await findToast(PASSWORD_COPIED)
      expect(PASSWORD_COPIED).toBe('Password copied.')
      expect(clipboard.written).toEqual([FAKE_PASSWORD])
      expect(stub.calls).toHaveLength(1)
      expect(stub.calls[0]).toMatchObject({ operationName: 'RevealSecret', variables: { id: 'sec-1' } })
      expect(written()).toBe(MASK)
      expect(button('Show password of app')).toBeInTheDocument()
    })

    it('copies the password that is shown, and asks for nothing more', async () => {
      const stub = stubGraphQL({ RevealSecret: revealed() })
      const clipboard = stubClipboard()
      mount()
      show()
      await shown()

      copy()

      await findToast(PASSWORD_COPIED)
      expect(clipboard.writeText).toHaveBeenCalledExactlyOnceWith(FAKE_PASSWORD)
      expect(clipboard.write).not.toHaveBeenCalled()
      expect(stub.calls).toHaveLength(1)
      expect(written()).toBe(FAKE_PASSWORD)
    })

    it.each(REFUSALS)('copies nothing, and says so in a toast, for %s', async (_label, reply, sentence) => {
      stubGraphQL({ RevealSecret: reply })
      const clipboard = stubClipboard()
      mount()

      copy()

      await findToast(nothingCopied(sentence), 'error')
      expect(clipboard.written).toEqual([])
      expect(clipboard.writeText).not.toHaveBeenCalled()
      expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(written()).toBe(MASK)
    })

    it('says a fixed sentence when the clipboard refuses a shown password, and keeps it shown', async () => {
      stubGraphQL({ RevealSecret: revealed() })
      const clipboard = stubClipboard()
      clipboard.writeText.mockImplementation(() => Promise.reject(new Error(`refused for ${FAKE_PASSWORD}`)))
      mount()
      show()
      await shown()

      copy()

      await findToast(COPY_UNAVAILABLE, 'error')
      expect(JSON.stringify(shownToasts())).not.toContain(FAKE_PASSWORD)
      expect(timesWritten()).toBe(1)
      expect(written()).toBe(FAKE_PASSWORD)
    })

    it('asks for nothing, and says it could not, in a browser with no clipboard', async () => {
      const stub = stubGraphQL({})
      mount()

      copy()

      await findToast(COPY_UNAVAILABLE, 'error')
      expect(stub.calls).toEqual([])
    })

    it('writes nothing once the component is gone', async () => {
      const { gate, release } = hold()
      const stub = stubGraphQL({ RevealSecret: { ...revealed(), gate } })
      const clipboard = stubClipboard()
      const { unmount } = mount()
      copy()
      await waitFor(() => {
        expect(stub.calls).toHaveLength(1)
      })

      unmount()
      release()
      await act(() => vi.advanceTimersByTimeAsync(100))

      expect(clipboard.written).toEqual([])
    })
  })

  it('leaves no trace of the password: not in a log, the address, the browser storage, an attribute or a toast', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method))
    stubGraphQL({ RevealSecret: [revealed(), revealed()] })
    stubClipboard()
    mount()

    copy()
    await findToast(PASSWORD_COPIED)
    show()
    await shown()
    copy()
    await findToast(PASSWORD_COPIED)

    for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(FAKE_PASSWORD)
    expect(window.location.href).not.toContain(FAKE_PASSWORD)
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain(FAKE_PASSWORD)
    expect(attributes()).not.toContain(FAKE_PASSWORD)
    expect(JSON.stringify(shownToasts())).not.toContain(FAKE_PASSWORD)
    // Only the line that was asked to show it writes it, and nothing does once it is hidden.
    expect(timesWritten()).toBe(1)
    fireEvent.click(button('Hide password of app'))
    expect(document.body.innerHTML).not.toContain(FAKE_PASSWORD)
  })

  describe('no stored password', () => {
    it('says so in text, with the eye and the copy button off', () => {
      const { container } = mount(null)

      expect(written()).toBe('No password stored')
      expect(container.querySelector('input, textarea')).toBeNull()
      expect(screen.getByText('No password stored', { selector: 'span' })).toHaveClass('text-ink-muted', 'whitespace-nowrap')
      expect(line()).not.toHaveAttribute('aria-describedby')
      expectIconButton(button('Show password of app'), 'No password stored', IconEye, 'bare')
      expectIconButton(button('Copy password of app'), 'No password stored', IconCopy, 'bare')
      expectOff(button('Show password of app'))
      expectOff(button('Copy password of app'))
      // A narrow table leaves the two out: they could do nothing, and the columns beside need the room.
      expect(button('Show password of app').parentElement).toHaveClass('@max-3xl:hidden')
      expect(button('Copy password of app').parentElement).toBe(button('Show password of app').parentElement)
      expect(container).toMatchSnapshot()
    })

    it('asks for nothing and copies nothing when its buttons are pressed', () => {
      const stub = stubGraphQL({})
      const clipboard = stubClipboard()
      mount(null)

      show()
      copy()

      expect(stub.calls).toEqual([])
      expect(clipboard.writeText).not.toHaveBeenCalled()
      expect(clipboard.write).not.toHaveBeenCalled()
      expect(shownToasts()).toStrictEqual([])
    })
  })
})
