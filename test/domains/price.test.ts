import { describe, expect, it } from 'vitest'

import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import { billingText, priceText, serviceBilling, termsText } from '@/domains/price'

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

describe('billingText', () => {
  it.each([
    [500, 'MONTHLY', 30, '€5.00 monthly, due in 30 days'],
    [500, 'MONTHLY', 1, '€5.00 monthly, due in 1 day'],
    [12_000, 'ANNUAL', 0, '€120.00 annual, due on receipt'],
    [0, 'ONE_OFF', 365, '€0.00 one-off, due in 365 days']
  ] as const)('writes %i cents invoiced %s with %i days to pay as "%s"', (cents, frequency, days, expected) => {
    expect(billingText(cents, frequency, days)).toBe(expected)
  })
})

describe('serviceBilling', () => {
  it('writes the billing line of a service that is invoiced on its own, even for a price of nothing and no days to pay', () => {
    expect(serviceBilling({ priceCents: 550, invoiceFrequency: 'MONTHLY', paymentTermsDays: 15 })).toBe(
      '€5.50 monthly, due in 15 days'
    )
    expect(serviceBilling({ priceCents: 0, invoiceFrequency: 'ONE_OFF', paymentTermsDays: 0 })).toBe(
      '€0.00 one-off, due on receipt'
    )
  })

  it('says nothing for a service that is not invoiced on its own', () => {
    expect(serviceBilling({ priceCents: null, invoiceFrequency: null, paymentTermsDays: null })).toBeNull()
    expect(serviceBilling({})).toBeNull()
  })

  it.each([
    ['the price', { invoiceFrequency: 'MONTHLY', paymentTermsDays: 15 }],
    ['the frequency', { priceCents: 550, paymentTermsDays: 15 }],
    ['the days to pay', { priceCents: 550, invoiceFrequency: 'MONTHLY' }]
  ] as const)('says nothing for a group that lacks %s', (_label, group) => {
    expect(serviceBilling(group)).toBeNull()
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
