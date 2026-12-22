import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useCopySecret } from '@/accounts/useCopySecret'
import type { SecretAnswer } from '@/accounts/useSecretReveal'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { stubClipboard } from '../helpers/clipboard'
import { shownToasts } from '../helpers/toasts'

const SHOWN = 'made-up shown value'
const ASKED = 'made-up asked value'

const mount = (revealed: string | null, answer: SecretAnswer) => {
  const read = vi.fn(() => Promise.resolve(answer))
  const { result } = renderHook(() => useCopySecret({ revealed, read }, 'Key copied.'), { wrapper: ToastProvider })

  return { read, press: () => act(() => result.current()) }
}

describe('useCopySecret', () => {
  it('copies what is shown as it is, and asks for nothing', async () => {
    const clipboard = stubClipboard()
    const { read, press } = mount(SHOWN, { value: ASKED })

    await press()

    expect(clipboard.written).toEqual([SHOWN])
    expect(read).not.toHaveBeenCalled()
    expect(shownToasts()).toStrictEqual([['Key copied.', 'notice']])
  })

  it('asks for a masked secret and puts it on the clipboard', async () => {
    const clipboard = stubClipboard()
    const { read, press } = mount(null, { value: ASKED })

    await press()

    await vi.waitFor(() => {
      expect(shownToasts()).toStrictEqual([['Key copied.', 'notice']])
    })
    expect(clipboard.written).toEqual([ASKED])
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('says why nothing was copied when the secret cannot be read', async () => {
    const clipboard = stubClipboard()
    const { press } = mount(null, { problem: 'Try again later.' })

    await press()

    await vi.waitFor(() => {
      expect(shownToasts()).toStrictEqual([['Nothing was copied. Try again later.', 'error']])
    })
    expect(clipboard.written).toEqual([])
  })
})
