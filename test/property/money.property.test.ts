import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { INVOICE_FREQUENCIES } from '@/domains/frequency'
import { centsToEuros, eurosToCents, formatEur, PRICE_CENTS_MAX } from '@/domains/money'
import { serviceBilling } from '@/domains/price'

import { stubLocale } from '../helpers/locale'

/** Locales that group and separate in different ways: points, commas, apostrophes, narrow spaces, lakhs, their own digits. */
const localeTags = fc.constantFrom('en-GB', 'it-IT', 'de-CH', 'fr-FR', 'es-ES', 'en-IN', 'pl-PL', 'ar-EG', 'fa-IR')

const cents = fc.oneof(fc.integer({ min: 0, max: PRICE_CENTS_MAX }), fc.integer({ min: 0, max: 1_000_000 }))

const separator = fc.constantFrom('', '.', ',', '.', ',', ' ', '’', "'", '\u00A0', '\u202F')

/** Texts shaped as a price, with separators and group sizes that are right or wrong, so that many come close to one. */
const priceLike = fc
  .tuple(
    fc.constantFrom('', '', '', ' ', '-', '€'),
    fc.stringMatching(/^\d{1,3}$/u),
    fc.array(fc.tuple(separator, fc.stringMatching(/^\d{2,3}$/u)), { maxLength: 2 }),
    fc.option(fc.tuple(separator, fc.stringMatching(/^\d{1,3}$/u)), { nil: ['', ''] as [string, string] })
  )
  .map(([before, first, groups, decimals]) => [before, first, ...groups.flat(), ...decimals].join(''))

describe('a price field', () => {
  it('reads back exactly the cents it was filled with, in every locale', async () => {
    await fc.assert(
      fc.property(localeTags, cents, (locale, value) => {
        stubLocale(locale)

        expect(eurosToCents(centsToEuros(value))).toBe(value)
        expect(eurosToCents(`  ${centsToEuros(value)} `)).toBe(value)
      }),
      { numRuns: 200 }
    )
  })

  it('answers whole cents the column holds, or null, for any text', async () => {
    await fc.assert(
      fc.property(
        localeTags,
        // Whole numbers of euro up to past the most the column holds, besides.
        fc.oneof(fc.string({ unit: 'binary' }), priceLike, priceLike, fc.nat(30_000_000).map(String)),
        (locale, text) => {
          stubLocale(locale)
          const read = eurosToCents(text)

          if (read === null) return

          expect(Number.isInteger(read)).toBe(true)
          expect(read).toBeGreaterThanOrEqual(0)
          expect(read).toBeLessThanOrEqual(PRICE_CENTS_MAX)
          // What was taken as a price means the same once the form writes it back.
          expect(eurosToCents(centsToEuros(read))).toBe(read)
        }
      ),
      { numRuns: 300 }
    )
  })

  it('takes no sign, currency symbol or third decimal', async () => {
    await fc.assert(
      fc.property(cents, fc.constantFrom('-', '+', '€', '$'), fc.integer({ min: 0, max: 9 }), (value, mark, digit) => {
        const typed = centsToEuros(value)

        expect(eurosToCents(`${mark}${typed}`)).toBeNull()
        expect(eurosToCents(`${typed}${mark}`)).toBeNull()
        expect(eurosToCents(`${typed}${String(digit)}`)).toBeNull()
      })
    )
  })
})

describe('the billing line of a service', () => {
  it('is there exactly when the price, the frequency and the terms all are', async () => {
    const field = <Value>(values: fc.Arbitrary<Value>) => fc.option(values, { nil: null })

    await fc.assert(
      fc.property(
        field(cents),
        field(fc.constantFrom(...INVOICE_FREQUENCIES)),
        field(fc.integer({ min: 0, max: 365 })),
        (priceCents, invoiceFrequency, paymentTermsDays) => {
          const line = serviceBilling({ priceCents, invoiceFrequency, paymentTermsDays })

          if (priceCents === null || invoiceFrequency === null || paymentTermsDays === null) {
            expect(line).toBeNull()
          } else {
            expect(line).toContain(formatEur(priceCents))
            expect(line).toContain(paymentTermsDays === 0 ? 'due on receipt' : `due in ${String(paymentTermsDays)} day`)
          }
        }
      )
    )
  })
})
