import { afterEach, describe, expect, it, vi } from 'vitest'

import { delay } from '@/lib/delay'

describe('delay', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('settles once the time asked for has passed, and not before', async () => {
    vi.useFakeTimers()
    const over = vi.fn()
    void delay(500).then(over)

    await vi.advanceTimersByTimeAsync(499)
    expect(over).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(over).toHaveBeenCalledTimes(1)
  })
})
