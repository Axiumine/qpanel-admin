import { describe, expect, it } from 'vitest'

import { dayOf, EMPTY_CELL } from '@/lib/format'

describe('dayOf', () => {
  it('keeps the day of an ISO 8601 UTC timestamp', () => {
    expect(dayOf('2026-11-28T09:30:00.000Z')).toBe('2026-11-28')
  })

  it('keeps the day of a timestamp that has no time', () => {
    expect(dayOf('2026-01-02')).toBe('2026-01-02')
  })
})

describe('EMPTY_CELL', () => {
  it('is an em dash', () => {
    expect(EMPTY_CELL).toBe('—')
  })
})
