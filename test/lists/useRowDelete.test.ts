import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ToastProvider } from '@/components/ui/ToastProvider'
import { useRowDelete } from '@/lists/useRowDelete'

import { shownToasts } from '../helpers/toasts'

const ROW = { id: '1', name: 'Alpha' }

describe('useRowDelete', () => {
  it('keeps why a delete was refused, then clears it, names the row and reads again when one works', async () => {
    const send = vi.fn<(row: typeof ROW) => Promise<string | null>>()
    const reload = vi.fn()
    const { result } = renderHook(() => useRowDelete(send, reload), { wrapper: ToastProvider })
    expect(result.current.refusal).toBeNull()

    send.mockResolvedValueOnce('It still has domains.')
    await act(() => result.current.remove(ROW))

    expect(send).toHaveBeenLastCalledWith(ROW)
    expect(result.current.refusal).toBe('It still has domains.')
    expect(shownToasts()).toStrictEqual([])
    expect(reload).not.toHaveBeenCalled()

    send.mockResolvedValueOnce(null)
    await act(() => result.current.remove(ROW))

    expect(result.current.refusal).toBeNull()
    expect(shownToasts()).toStrictEqual([['Deleted Alpha.', 'notice']])
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
