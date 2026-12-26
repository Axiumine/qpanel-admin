import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { IconX } from '@/components/ui/icons'
import { ToastProvider } from '@/components/ui/ToastProvider'
import type { Toasts } from '@/lib/toasts'
import { TOAST_MS, useToasts } from '@/lib/toasts'

import { expectIconButton } from '../../helpers/icons'
import { renderRoute } from '../../helpers/render'
import { shownToasts, toastItems } from '../../helpers/toasts'

/** The toasts' functions, as a component below the provider gets them. */
const mount = () => renderHook(() => useToasts(), { wrapper: ToastProvider })

/** Calls one of them inside `act`, so that React draws what it did. */
const run = <T,>(call: () => T): T => {
  let answer: T | undefined
  act(() => {
    answer = call()
  })

  return answer as T
}

const show = (toasts: Toasts, ...contents: Parameters<Toasts['show']>[0][]) =>
  contents.map((content) => run(() => toasts.show(content)))

const messages = () => shownToasts().map(([message]) => message)

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useToasts', () => {
  it('fails, and says why, outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(() => renderHook(() => useToasts())).toThrow('useToasts needs a ToastProvider above it.')
  })

  it('answers the same functions for as long as the provider is there, so that an effect may depend on them', () => {
    const { result, rerender } = mount()
    const first = result.current

    show(first, { message: 'Said.' })
    rerender()

    expect(result.current).toBe(first)
  })
})

describe('ToastProvider', () => {
  it('draws the pages below it, and a list of toasts at the end of the body with nothing in it', () => {
    const { container } = render(
      <ToastProvider>
        <p>A page.</p>
      </ToastProvider>
    )

    expect(container).toHaveTextContent('A page.')
    const region = screen.getByRole('region', { name: 'Notifications (F8)' })
    expect(region.parentElement).toBe(document.body)
    expect(container).not.toContainElement(region)
    expect(toastItems()).toEqual([])
  })

  it('shows what it is asked to say, as a notice unless told otherwise, oldest first', () => {
    const { result } = mount()

    show(result.current, { message: 'First.' }, { message: 'Second.', tone: 'error' }, { message: 'Third.', tone: 'notice' })

    expect(shownToasts()).toStrictEqual([
      ['First.', 'notice'],
      ['Second.', 'error'],
      ['Third.', 'notice']
    ])
  })

  it('draws a notice and an error in their own colours, in the corner of the window', () => {
    const { result } = mount()

    show(result.current, { message: 'Done.' }, { message: 'Not done.', tone: 'error' })

    const [notice, error] = toastItems()
    expect(notice).toHaveClass('border-line', 'text-ink')
    expect(notice).not.toHaveClass('text-danger')
    expect(error).toHaveClass('border-danger', 'text-danger')
    expect(error).not.toHaveClass('text-ink')
    expect(screen.getByRole('list')).toHaveClass('fixed', 'right-4', 'bottom-4', 'z-50')
    expect(screen.getByRole('region', { name: 'Notifications (F8)' })).toMatchSnapshot()
  })

  it('tells a screen reader of what it shows', async () => {
    const { result } = mount()

    show(result.current, { message: 'Deleted Datacenter 1.' })

    // Radix says it in an element of its own, filled a moment after it appears.
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Deleted Datacenter 1.')
    })
    expect(screen.getByRole('status')).not.toHaveTextContent('Close')
  })

  it('answers an id of its own for every toast, never 0', () => {
    const { result } = mount()

    const ids = show(result.current, { message: 'a' }, { message: 'b' }, { message: 'c', channel: 'x' })

    expect(new Set(ids).size).toBe(3)
    expect(ids).not.toContain(0)
  })

  it('keeps one toast of a channel, the last, and replaces nothing that has none or another', () => {
    const { result } = mount()

    show(
      result.current,
      { message: 'plain' },
      { message: 'old', channel: 'copy' },
      { message: 'other', channel: 'save' },
      { message: 'new', channel: 'copy' }
    )

    expect(messages()).toEqual(['plain', 'other', 'new'])

    show(result.current, { message: 'plain too' })

    expect(messages()).toEqual(['plain', 'other', 'new', 'plain too'])
  })

  it('takes away the toast it is told to, and no other, and does nothing for one that is gone', () => {
    const { result } = mount()
    const [first] = show(result.current, { message: 'one' }, { message: 'two' })

    run(() => result.current.dismiss(first!))
    expect(messages()).toEqual(['two'])

    run(() => result.current.dismiss(first!))
    run(() => result.current.dismiss(0))
    expect(messages()).toEqual(['two'])
  })

  it('closes a toast by its own button, an icon with a tooltip, and no other', async () => {
    const { result } = mount()
    show(result.current, { message: 'one', tone: 'error' }, { message: 'two' })
    const button = within(toastItems()[0]!).getByRole('button', { name: 'Close notification' })
    expectIconButton(button, 'Close notification', IconX)

    fireEvent.click(button)

    await waitFor(() => {
      expect(messages()).toEqual(['two'])
    })
  })

  it('closes the newest toast on Escape, wherever the keyboard is', async () => {
    const { result } = mount()
    show(result.current, { message: 'one' }, { message: 'two' })

    fireEvent.keyDown(document.body, { key: 'Escape' })

    await waitFor(() => {
      expect(messages()).toEqual(['one'])
    })
  })

  it('gives a notice a time and an error none', () => {
    expect(TOAST_MS).toStrictEqual({ notice: 6_000, error: Number.POSITIVE_INFINITY })
  })

  it('takes a notice away by itself after its time, and not before', () => {
    vi.useFakeTimers()
    const { result } = mount()
    show(result.current, { message: 'For a while.' })

    wait(5_999)
    expect(messages()).toEqual(['For a while.'])

    wait(1)
    expect(toastItems()).toEqual([])
  })

  it('leaves an error up until it is closed', () => {
    vi.useFakeTimers()
    const { result } = mount()
    show(result.current, { message: 'Not done.', tone: 'error' })

    wait(3_600_000)

    expect(messages()).toEqual(['Not done.'])
  })

  it('makes an error an alert, and a notice none', () => {
    const { result } = mount()

    show(result.current, { message: 'Done.' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    show(result.current, { message: 'Not done.', tone: 'error' })
    expect(screen.getByRole('alert')).toHaveTextContent('Not done.')
    expect(screen.getByRole('alert')).not.toHaveTextContent('Done.Not done.')
  })

  it("leaves an error's words out of Radix's announcement: the alert says them, once", async () => {
    const { result } = mount()

    show(result.current, { message: 'Not done.', tone: 'error' })

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Notification')
    })
    expect(screen.getByRole('status')).not.toHaveTextContent('Not done.')
  })

  it('has a repeated error once, as the newest, and a repeated notice twice', () => {
    const { result } = mount()

    const [first] = show(result.current, { message: 'Not done.', tone: 'error' }, { message: 'Done.' })
    const [again] = show(result.current, { message: 'Not done.', tone: 'error' }, { message: 'Done.' })

    expect(again).not.toBe(first)
    expect(messages()).toEqual(['Done.', 'Not done.', 'Done.'])
  })
})

describe('the toasts of the app', () => {
  it.each(['/login', '/confirm-email', '/settings'])('are there on %s', async (path) => {
    await renderRoute(path, path === '/settings' ? undefined : { session: null })

    expect(await screen.findByRole('region', { name: 'Notifications (F8)' })).toBeInTheDocument()
  })
})
