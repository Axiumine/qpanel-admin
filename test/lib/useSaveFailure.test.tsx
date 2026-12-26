import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ToastContext } from '@/lib/toasts'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

const mount = (mark?: (refusal: string) => void) => {
  let last = 0
  const toasts = { show: vi.fn(() => ++last), dismiss: vi.fn() }
  // StrictMode runs the effect, undoes it and runs it again: the form must still count as open.
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <ToastContext.Provider value={toasts}>{children}</ToastContext.Provider>
    </StrictMode>
  )

  return { toasts, ...renderHook(() => useSaveFailure(mark), { wrapper }) }
}

describe('useSaveFailure', () => {
  it('says nothing before a save', () => {
    const { toasts } = mount()

    expect(toasts.show).not.toHaveBeenCalled()
  })

  it('says a refusal in a toast, marks its field, and takes the toast away after a save that worked', () => {
    const mark = vi.fn()
    const { result, toasts } = mount(mark)

    result.current('No.')

    expect(toasts.show).toHaveBeenCalledExactlyOnceWith({ message: 'No.', tone: 'error' })
    expect(mark).toHaveBeenCalledExactlyOnceWith('No.')
    toasts.dismiss.mockClear()

    result.current(null)

    expect(toasts.dismiss).toHaveBeenCalledExactlyOnceWith(1)
    expect(toasts.show).toHaveBeenCalledTimes(1)
    expect(mark).toHaveBeenCalledTimes(1)
  })

  it('takes the last toast away before the same refusal is said again', () => {
    const { result, toasts } = mount()

    result.current('No.')
    toasts.dismiss.mockClear()
    result.current('No.')

    expect(toasts.dismiss).toHaveBeenCalledExactlyOnceWith(1)
    expect(toasts.show).toHaveBeenCalledTimes(2)
  })

  it('says which form it was when the refusal comes after the form was closed, and marks nothing', () => {
    const mark = vi.fn()
    const { result, toasts, unmount } = mount(mark)
    const report = result.current
    unmount()

    report('No.')

    expect(toasts.show).toHaveBeenCalledExactlyOnceWith({ message: 'Earlier action not done. No.', tone: 'error' })
    expect(mark).not.toHaveBeenCalled()
  })

  it('takes its toast away when a save works after the form was closed', () => {
    const { result, toasts, unmount } = mount()
    const report = result.current
    report('No.')
    unmount()
    toasts.dismiss.mockClear()

    report(null)

    expect(toasts.dismiss).toHaveBeenCalledExactlyOnceWith(1)
    expect(toasts.show).toHaveBeenCalledTimes(1)
  })
})

describe('takenField', () => {
  it('marks the field for its own sentence, and for no other', () => {
    const mark = vi.fn()
    const field = takenField('The name is taken.', mark)

    field('Could not save.')
    expect(mark).not.toHaveBeenCalled()

    field('The name is taken.')
    expect(mark).toHaveBeenCalledExactlyOnceWith({ message: 'The name is taken.' })
  })
})
