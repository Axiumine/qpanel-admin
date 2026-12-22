import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ToastContext } from '@/lib/toasts'
import { useSaveFailure } from '@/lib/useSaveFailure'

const mount = () => {
  const toasts = { show: vi.fn(() => 1), dismiss: vi.fn() }
  // StrictMode runs the effect, undoes it and runs it again: the form must still count as open.
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <ToastContext.Provider value={toasts}>{children}</ToastContext.Provider>
    </StrictMode>
  )

  return { toasts, ...renderHook(() => useSaveFailure(), { wrapper }) }
}

describe('useSaveFailure', () => {
  it('has nothing to say before a save', () => {
    const { result } = mount()

    expect(result.current[0]).toBeNull()
  })

  it('says a refusal in the form, and drops it after a save that worked', () => {
    const { result, toasts } = mount()

    act(() => {
      result.current[1]('No.')
    })
    expect(result.current[0]).toBe('No.')

    act(() => {
      result.current[1](null)
    })
    expect(result.current[0]).toBeNull()
    expect(toasts.show).not.toHaveBeenCalled()
  })

  it('says in a toast a refusal that comes after the form was closed', () => {
    const { result, toasts, unmount } = mount()
    const report = result.current[1]
    unmount()

    report('No.')

    expect(toasts.show).toHaveBeenCalledExactlyOnceWith({ message: 'From the form you closed: No.', tone: 'error' })
  })

  it('says nothing of a save that worked after the form was closed', () => {
    const { result, toasts, unmount } = mount()
    const report = result.current[1]
    unmount()

    report(null)

    expect(toasts.show).not.toHaveBeenCalled()
  })
})
