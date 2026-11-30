import { describe, expect, it } from 'vitest'

import { countOf, dayOf, EMPTY_CELL, formatNumber, momentOf } from '@/lib/format'

import { stubLocale } from '../helpers/locale'

describe('formatNumber', () => {
  it.each([
    ['en-GB', '1,234,567'],
    ['it-IT', '1.234.567'],
    ['de-CH', "1'234'567"]
  ])('writes a number the way of %s', (locale, expected) => {
    stubLocale(locale)

    expect(formatNumber(1_234_567)).toBe(expected)
  })
})

describe('dayOf', () => {
  it.each([
    ['en-GB', '08/11/2026'],
    ['en-US', '11/08/2026'],
    ['de-DE', '08.11.2026'],
    ['it-IT', '08/11/2026']
  ])('writes the day of an ISO 8601 UTC timestamp in digits, the way of %s', (locale, expected) => {
    stubLocale(locale)

    expect(dayOf('2026-11-08T09:30:00.000Z')).toBe(expected)
  })

  it('writes a day that has no time', () => {
    expect(dayOf('2026-01-02')).toBe('02/01/2026')
  })

  it('writes the UTC day at both ends of it', () => {
    expect(dayOf('2026-11-28T00:00:00.000Z')).toBe('28/11/2026')
    expect(dayOf('2026-11-28T23:59:59.999Z')).toBe('28/11/2026')
  })
})

describe('momentOf', () => {
  it.each([
    ['en-GB', '08/11/2026, 21:30:05 UTC'],
    ['en-US', '11/08/2026, 09:30:05 PM UTC'],
    ['de-DE', '08.11.2026, 21:30:05 UTC']
  ])('writes the day and the time to the second the way of %s, and says it is UTC', (locale, expected) => {
    stubLocale(locale)

    expect(momentOf('2026-11-08T21:30:05.123Z')).toBe(expected)
  })

  it('writes a morning hour with its zero', () => {
    expect(momentOf('2026-01-02T03:04:05.000Z')).toBe('02/01/2026, 03:04:05 UTC')
  })
})

describe('countOf', () => {
  it.each([
    [0, '0 domains'],
    [1, '1 domain'],
    [2, '2 domains'],
    [12_345, '12,345 domains']
  ])('says %i of them', (count, text) => {
    expect(countOf(count, 'domain')).toBe(text)
  })

  it('writes the number the way of the locale', () => {
    stubLocale('it-IT')

    expect(countOf(12_345, 'domain')).toBe('12.345 domains')
  })
})

describe('EMPTY_CELL', () => {
  it('is an em dash', () => {
    expect(EMPTY_CELL).toBe('—')
  })
})
