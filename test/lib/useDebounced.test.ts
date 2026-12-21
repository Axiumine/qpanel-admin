import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useDebounced } from '@/lib/useDebounced'

const wait = (milliseconds: number) => {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

describe('useDebounced', () => {
  it('holds the first value at once, then each later one only after it has stayed that long', () => {
    vi.useFakeTimers()
    const { result, rerender, unmount } = renderHook(({ value, delay }) => useDebounced(value, delay), {
      initialProps: { value: 'a', delay: 100 }
    })
    expect(result.current).toBe('a')

    rerender({ value: 'b', delay: 100 })
    wait(99)
    rerender({ value: 'c', delay: 100 })
    wait(99)
    expect(result.current).toBe('a')

    wait(1)
    expect(result.current).toBe('c')

    rerender({ value: 'c', delay: 10 })
    rerender({ value: 'd', delay: 10 })
    wait(10)
    expect(result.current).toBe('d')

    rerender({ value: 'e', delay: 10 })
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
