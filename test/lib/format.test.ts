import { describe, expect, it } from 'vitest'

import { countOf, dayOf, EMPTY_CELL, momentOf } from '@/lib/format'

describe('dayOf', () => {
  it('keeps the day of an ISO 8601 UTC timestamp', () => {
    expect(dayOf('2026-11-28T09:30:00.000Z')).toBe('2026-11-28')
  })

  it('keeps the day of a timestamp that has no time', () => {
    expect(dayOf('2026-01-02')).toBe('2026-01-02')
  })
})

describe('momentOf', () => {
  it('keeps the day and the time to the second of an ISO 8601 UTC timestamp, and says it is UTC', () => {
    expect(momentOf('2026-11-28T09:30:05.123Z')).toBe('2026-11-28 09:30:05 UTC')
  })
})

describe('countOf', () => {
  it.each([
    [0, '0 domains'],
    [1, '1 domain'],
    [2, '2 domains']
  ])('says %i of them', (count, text) => {
    expect(countOf(count, 'domain')).toBe(text)
  })
})

describe('EMPTY_CELL', () => {
  it('is an em dash', () => {
    expect(EMPTY_CELL).toBe('—')
  })
})
