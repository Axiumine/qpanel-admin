import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { IconRetry } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { expectIconButton } from '../../helpers/icons'
import { shownToasts } from '../../helpers/toasts'

const WORDS = 'The things could not be read.'

const page = (failed: boolean, onRetry = vi.fn(), cause: unknown = 'first', busy = false) => (
  <main>
    <h1>Things</h1>
    {failed ? <LoadFailure message={WORDS} cause={cause} busy={busy} onRetry={onRetry} /> : <p>Read.</p>}
  </main>
)

const button = () => screen.getByRole('button', { name: 'Try again' })

describe('LoadFailure', () => {
  it('says why, with a button to ask again that sends nothing of the press along', () => {
    const onRetry = vi.fn()
    render(page(true, onRetry), { wrapper: ToastProvider })

    expect(screen.getByRole('alert')).toHaveTextContent(WORDS)
    // In the place of the list too, so that the page is not blank.
    expect(screen.getByRole('main')).toHaveTextContent(WORDS)
    expectIconButton(button(), 'Try again', IconRetry)
    expect(onRetry).not.toHaveBeenCalled()

    fireEvent.click(button())

    expect(onRetry.mock.calls).toEqual([[]])
  })

  it('says it is asking again, with a button that takes no second press and keeps the focus', async () => {
    const onRetry = vi.fn()
    const { rerender } = render(page(true, onRetry), { wrapper: ToastProvider })
    // The line is there before it has words, so that they are read out as they come.
    const line = within(screen.getByRole('main')).getByRole('status')
    expect(line).toHaveTextContent(/^$/u)
    expect(button()).not.toHaveAttribute('aria-disabled')
    act(() => {
      button().focus()
    })

    await act(async () => {
      rerender(page(true, onRetry, 'first', true))
    })

    expect(line).toHaveTextContent('Trying again…')
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    expect(button()).toHaveFocus()
    fireEvent.click(button())
    expect(onRetry).not.toHaveBeenCalled()

    await act(async () => {
      rerender(page(true, onRetry, 'second'))
    })

    expect(line).toHaveTextContent(/^$/u)
    expect(button()).not.toHaveAttribute('aria-disabled')
  })

  it('gives the focus to the heading once the list is read', async () => {
    const { rerender } = render(page(true), { wrapper: ToastProvider })
    act(() => {
      button().focus()
    })
    fireEvent.click(button())

    await act(async () => {
      rerender(page(false))
    })

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Things' }))
  })

  it('says a retry that fails again, once the toast of the first was closed', async () => {
    const { rerender } = render(page(true), { wrapper: ToastProvider })
    fireEvent.click(screen.getByRole('button', { name: 'Close notification' }))
    expect(shownToasts()).toStrictEqual([])

    await act(async () => {
      rerender(page(true, vi.fn(), 'first'))
    })
    expect(shownToasts()).toStrictEqual([])

    await act(async () => {
      rerender(page(true, vi.fn(), 'second'))
    })
    expect(shownToasts()).toStrictEqual([[WORDS, 'error']])
  })

  it('takes the toast away with the failure', async () => {
    const { rerender } = render(page(true), { wrapper: ToastProvider })
    expect(shownToasts()).toStrictEqual([[WORDS, 'error']])

    await act(async () => {
      rerender(page(false))
    })

    expect(shownToasts()).toStrictEqual([])
  })
})
