import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ToastProvider } from '@/components/ui/ToastProvider'
import { useRowDelete } from '@/lists/useRowDelete'

import { shownToasts } from '../helpers/toasts'

const ROW = { id: '1', name: 'Alpha' }

describe('useRowDelete', () => {
  it('says why a delete was refused, then takes it away, names the row and reads again when one works', async () => {
    const send = vi.fn<(row: typeof ROW) => Promise<string | null>>()
    const reload = vi.fn()
    const { result } = renderHook(() => useRowDelete(send, reload), { wrapper: ToastProvider })
    expect(shownToasts()).toStrictEqual([])

    send.mockResolvedValueOnce('It still has domains.')
    await act(() => result.current.remove(ROW))

    expect(send).toHaveBeenLastCalledWith(ROW)
    expect(shownToasts()).toStrictEqual([['It still has domains.', 'error']])
    expect(reload).not.toHaveBeenCalled()

    send.mockResolvedValueOnce(null)
    await act(() => result.current.remove(ROW))

    expect(shownToasts()).toStrictEqual([['Deleted Alpha.', 'notice']])
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
