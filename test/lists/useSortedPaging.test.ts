import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useSortedPaging } from '@/lists/useSortedPaging'

const BY_NAME = [{ field: 'NAME', direction: 'ASC' }] as const

describe('useSortedPaging', () => {
  it('starts on the first page, in the default order', () => {
    const { result } = renderHook(() => useSortedPaging<'NAME'>())

    expect(result.current.sort).toEqual([])
    expect(result.current.page).toBe(1)
  })

  it('goes back to the first page when the sort changes, and keeps the sort when the page turns', () => {
    const { result } = renderHook(() => useSortedPaging<'NAME'>())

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
})
