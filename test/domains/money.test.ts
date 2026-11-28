import { describe, expect, it } from 'vitest'

import { centsToEuros, eurosToCents, formatEur, PRICE_CENTS_MAX } from '@/domains/money'

describe('eurosToCents', () => {
  it.each([
    ['whole euros', '12', 1200],
    ['no euros, only cents', '0.05', 5],
    ['zero', '0', 0],
    ['two decimals', '12.50', 1250],
    ['one decimal, which is tens of cents', '12.5', 1250],
    ['a comma for the point', '12,50', 1250],
    ['a price that floats get wrong', '0.29', 29],
    ['another one', '1.15', 115],
    ['spaces around it', '  7.99  ', 799],
    ['leading zeros', '007.10', 710],
    ['ten digits of euro', '21474836.47', PRICE_CENTS_MAX]
  ])('reads %s', (_label, text, expected) => {
    expect(eurosToCents(text)).toBe(expected)
  })

  it.each([
    ['nothing', ''],
    ['only spaces', '   '],
    ['a minus sign', '-1'],
    ['a plus sign', '+1'],
    ['a currency symbol', '€12'],
    ['a currency code', '12 EUR'],
    ['a thousands separator', '1,000.00'],
    ['three decimals', '12.505'],
    ['a point and no decimals', '12.'],
    ['a point and nothing before it', '.5'],
    ['two points', '1.2.3'],
    ['an exponent', '1e3'],
    ['words', 'twelve'],
    ['one cent more than the column holds', '21474836.48'],
    ['more euro than the column holds', '99999999999']
  ])('refuses %s', (_label, text) => {
    expect(eurosToCents(text)).toBeNull()
  })

  it('knows the most it can hold', () => {
    expect(PRICE_CENTS_MAX).toBe(2_147_483_647)
  })
})

describe('centsToEuros', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [50, '0.50'],
    [100, '1.00'],
    [1250, '12.50'],
    [123_456_789, '1234567.89'],
    [PRICE_CENTS_MAX, '21474836.47']
  ])('writes %i cents as %s', (cents, expected) => {
    expect(centsToEuros(cents)).toBe(expected)
  })

  it('writes what eurosToCents reads, for every price in a spread', () => {
    for (const cents of [0, 1, 9, 10, 99, 100, 101, 1999, 2000, 100_000, 2_147_483_647]) {
      expect(eurosToCents(centsToEuros(cents))).toBe(cents)
    }
  })
})

describe('formatEur', () => {
  it.each([
    [0, '€0.00'],
    [5, '€0.05'],
    [1250, '€12.50'],
    [123_456, '€1,234.56'],
    [100_000_000, '€1,000,000.00']
  ])('writes %i cents as %s', (cents, expected) => {
    expect(formatEur(cents)).toBe(expected)
  })
})
