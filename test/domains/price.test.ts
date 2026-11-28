import { describe, expect, it } from 'vitest'

import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import { priceText, termsText } from '@/domains/price'

describe('priceText', () => {
  it.each([
    [1000, 'MONTHLY', '€10.00 monthly'],
    [3000, 'QUARTERLY', '€30.00 quarterly'],
    [6000, 'SEMIANNUAL', '€60.00 every six months'],
    [12_000, 'ANNUAL', '€120.00 annual'],
    [5050, 'ONE_OFF', '€50.50 one-off']
  ] as const)('writes %i cents invoiced %s as "%s"', (cents, frequency, expected) => {
    expect(priceText(cents, frequency)).toBe(expected)
  })
})

describe('termsText', () => {
  it.each([
    [0, 'On receipt'],
    [1, '1 day'],
    [2, '2 days'],
    [30, '30 days'],
    [365, '365 days']
  ])('writes %i days as "%s"', (days, expected) => {
    expect(termsText(days)).toBe(expected)
  })
})

describe('the invoice frequencies', () => {
  it('are the five of the service, in the order a picker lists them, each with its words', () => {
    expect(INVOICE_FREQUENCIES.map((frequency) => [frequency, FREQUENCY_LABEL[frequency]])).toEqual([
      ['MONTHLY', 'Monthly'],
      ['QUARTERLY', 'Quarterly'],
      ['SEMIANNUAL', 'Every six months'],
      ['ANNUAL', 'Annual'],
      ['ONE_OFF', 'One-off']
    ])
  })
})
