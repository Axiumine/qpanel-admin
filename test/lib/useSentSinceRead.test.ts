import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useSentSinceRead } from '@/lib/useSentSinceRead'

const FIRST = ['a']
const SECOND = ['a']

const read = () => renderHook(({ value }) => useSentSinceRead<string[], string>(value), { initialProps: { value: FIRST } })

describe('useSentSinceRead', () => {
  it('has nothing until something is sent', () => {
    const { result } = read()

    expect(result.current[0]).toBeUndefined()
  })

  it('keeps what was sent while the read is the same one, and drops it at the next', () => {
    const { result, rerender } = read()
    act(() => {
      result.current[1]('b')
    })

    rerender({ value: FIRST })
    expect(result.current[0]).toBe('b')

    // Another read that says the same is still another read.
    rerender({ value: SECOND })
    expect(result.current[0]).toBeUndefined()
  })

  it('stands for the read there is when the service takes it, not for the one the save started from', () => {
    const { result, rerender } = read()
    const remember = result.current[1]
    rerender({ value: SECOND })

    act(() => {
      remember('b')
    })

    expect(result.current[0]).toBe('b')
  })
})
