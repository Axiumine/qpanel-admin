import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ToastProvider } from '@/components/ui/ToastProvider'
import { useOneEditor } from '@/lib/useOneEditor'

import { shownToasts } from '../helpers/toasts'

const open = () => {
  const onChanged = vi.fn()
  const { result } = renderHook(() => useOneEditor<string>(onChanged), { wrapper: ToastProvider })

  return { onChanged, result }
}

describe('useOneEditor', () => {
  it('has no form open and nothing said to begin with', () => {
    const { result } = open()

    expect(result.current.editor).toBeNull()
    expect(shownToasts()).toStrictEqual([])
  })

  it('opens one form, and another in its place, taking away the refusal that was said', () => {
    const { result, onChanged } = open()

    act(() => {
      result.current.open('first')
    })
    act(() => {
      result.current.report('No.')
    })
    expect(result.current.editor).toBe('first')
    expect(shownToasts()).toStrictEqual([['No.', 'error']])

    act(() => {
      result.current.open('second')
    })
    expect(result.current.editor).toBe('second')
    expect(shownToasts()).toStrictEqual([])
    expect(onChanged).not.toHaveBeenCalled()
  })

  it('closes a form, telling nobody', () => {
    const { result, onChanged } = open()
    act(() => {
      result.current.open('first')
    })

    act(() => {
      result.current.close()
    })

    expect(result.current.editor).toBeNull()
    expect(onChanged).not.toHaveBeenCalled()
  })

  it('closes the form of what was saved and asks for a new read', () => {
    const { result, onChanged } = open()
    act(() => {
      result.current.open('first')
    })

    act(() => {
      result.current.done()
    })

    expect(result.current.editor).toBeNull()
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('leaves open the form opened while the other was being saved', () => {
    const { result, onChanged } = open()
    act(() => {
      result.current.open('first')
    })
    const { done } = result.current
    act(() => {
      result.current.open('second')
    })

    act(() => {
      done()
    })

    expect(result.current.editor).toBe('second')
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it('still closes a form that was asked for again while it was being saved', () => {
    const { result } = open()
    act(() => {
      result.current.open('first')
    })
    const { done } = result.current
    act(() => {
      result.current.open('first')
    })

    act(() => {
      done()
    })

    expect(result.current.editor).toBeNull()
  })

  it('keeps the very form that was open when it is asked for again', () => {
    const onChanged = vi.fn()
    const { result } = renderHook(() => useOneEditor<{ id: string }>(onChanged), { wrapper: ToastProvider })
    const first = { id: 'a' }
    act(() => {
      result.current.open(first)
    })

    act(() => {
      result.current.open({ id: 'a' })
    })
    expect(result.current.editor).toBe(first)

    act(() => {
      result.current.open({ id: 'b' })
    })
    expect(result.current.editor).toStrictEqual({ id: 'b' })
  })

  it('leaves open the same form, cancelled and opened again while it was being saved', () => {
    const { result } = renderHook(() => useOneEditor<string>(vi.fn()), { wrapper: ToastProvider })
    act(() => {
      result.current.open('create')
    })
    const { done } = result.current
    act(() => {
      result.current.close()
    })
    act(() => {
      result.current.open('create')
    })

    act(() => {
      done()
    })

    expect(result.current.editor).toBe('create')
  })
})
