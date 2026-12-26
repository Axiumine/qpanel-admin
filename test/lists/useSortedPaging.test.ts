import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FILTER_DELAY_MS, useSortedPaging } from '@/lists/useSortedPaging'

const BY_NAME = [{ field: 'NAME', direction: 'ASC' }] as const

const paging = () => renderHook(() => useSortedPaging<'NAME'>())

describe('useSortedPaging', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const pause = (milliseconds: number) => {
    act(() => {
      vi.advanceTimersByTime(milliseconds)
    })
  }

  it('starts on the first page, in the default order, with nothing typed', () => {
    const { result } = paging()

    expect(result.current.sort).toEqual([])
    expect(result.current.page).toBe(1)
    expect(result.current.filters).toEqual({})
    expect(result.current.applied).toEqual({})
  })

  it('goes back to the first page when the sort changes, and keeps the sort when the page turns', () => {
    const { result } = paging()

    act(() => {
      result.current.setPage(3)
    })
    expect(result.current.page).toBe(3)

    act(() => {
      result.current.onSort(BY_NAME)
    })
    expect(result.current.sort).toEqual(BY_NAME)
    expect(result.current.page).toBe(1)

    act(() => {
      result.current.setPage(2)
    })
    expect(result.current.sort).toEqual(BY_NAME)
  })

  it('asks with what is typed once the typing has paused for a quarter of a second, from the first page', () => {
    const { result } = paging()
    act(() => {
      result.current.setPage(3)
    })

    act(() => {
      result.current.onFilter('name', 'a')
    })
    expect(result.current.filters).toEqual({ name: 'a' })
    pause(200)
    act(() => {
      result.current.onFilter('city', 'b')
    })
    pause(249)

    expect(FILTER_DELAY_MS).toBe(250)
    expect(result.current.applied).toEqual({})
    expect(result.current.page).toBe(3)

    pause(1)

    expect(result.current.applied).toEqual({ name: 'a', city: 'b' })
    expect(result.current.page).toBe(1)
  })

  it('waits for nothing once the list is gone', () => {
    const { result, unmount } = paging()
    act(() => {
      result.current.onFilter('name', 'a')
    })
    expect(vi.getTimerCount()).toBe(1)

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
