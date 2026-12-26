import { describe, expect, it } from 'vitest'

import { centsToEuros, eurosToCents, formatEur, formatMoney, PRICE_CENTS_MAX } from '@/domains/money'

import { stubLocale } from '../helpers/locale'

/** What a locale writes between a number and its euro sign, and between the groups of a French number. */
const NBSP = ' '
const NARROW = ' '

describe('eurosToCents', () => {
  it.each([
    ['whole euros', '12', 1200],
    ['no euros, only cents', '0.05', 5],
    ['zero', '0', 0],
    ['two decimals', '12.50', 1250],
    ['one decimal, which is tens of cents', '12.5', 1250],
    ['a price that floats get wrong', '0.29', 29],
    ['another one', '1.15', 115],
    ['spaces around it', '  7.99  ', 799],
    ['leading zeros', '007.10', 710],
    ['four digits with no group', '1234', 123_400],
    ['thousands grouped', '1,000.00', 100_000],
    ['thousands grouped and no decimals', '1,234', 123_400],
    ['millions grouped', '1,234,567.8', 123_456_780],
    ['ten digits of euro', '21474836.47', PRICE_CENTS_MAX],
    ['the most the column holds, grouped', '21,474,836.47', PRICE_CENTS_MAX]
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
    ['a comma for the point, which groups thousands here', '12,50'],
    ['a group of two', '1,00'],
    ['a group of four', '1,0000'],
    ['a first group of nothing', ',000'],
    ['a first group of zero', '0,001'],
    ['a space for the comma', '1 000'],
    ['an apostrophe for the comma', "1'000"],
    ['three decimals', '12.505'],
    ['a point and no decimals', '12.'],
    ['a point and nothing before it', '.5'],
    ['two points', '1.2.3'],
    ['an exponent', '1e3'],
    ['a hexadecimal number', '0x10'],
    ['an exponent before decimals', '1e3.5'],
    ['words', 'twelve'],
    ['a line break', '1\n2.50'],
    ['not a number', 'NaN'],
    ['one cent more than the column holds', '21474836.48'],
    ['more euro than the column holds', '99999999999']
  ])('refuses %s', (_label, text) => {
    expect(eurosToCents(text)).toBeNull()
  })

  it.each([
    ['it-IT', 'a comma and two decimals', '12,50', 1250],
    ['it-IT', 'a comma and one decimal', '12,5', 1250],
    ['it-IT', 'a point, which can only be the decimal separator before two digits', '12.50', 1250],
    ['it-IT', 'a point before one digit', '1234.5', 123_450],
    ['it-IT', 'a point before three digits, which groups thousands', '1.234', 123_400],
    ['it-IT', 'thousands grouped and decimals', '1.234,50', 123_450],
    ['it-IT', 'millions grouped', '1.234.567', 123_456_700],
    ['es-ES', 'four digits grouped, which the locale would not write itself', '1.234,50', 123_450],
    ['es-ES', 'four digits not grouped', '1234,50', 123_450],
    ['fr-FR', 'groups of the narrow space the locale writes', `1${NARROW}234,50`, 123_450],
    ['fr-FR', 'groups of a space as a keyboard types it', '1 234,50', 123_450],
    ['fr-FR', 'groups of a no-break space', `1${NBSP}234,50`, 123_450],
    ['fr-FR', 'a point for the comma', '12.50', 1250],
    ['de-CH', 'groups of an apostrophe', "1'234.50", 123_450],
    ['de-CH', 'groups of a typographic apostrophe', '1’234.50', 123_450],
    ['hi-IN', 'groups of two above the thousands', '12,34,567', 123_456_700],
    ['ar-EG', 'the digits 0 to 9, whatever the locale writes', '1,234.50', 123_450]
  ])('in %s reads %s', (locale, _label, text, expected) => {
    stubLocale(locale)

    expect(eurosToCents(text)).toBe(expected)
  })

  it.each([
    ['it-IT', 'a comma that groups nothing', '1,234.50'],
    ['it-IT', 'a point twice, as group and as decimal', '1.234.50'],
    ['it-IT', 'a point as decimal after a space', '1 2.50'],
    ['it-IT', 'a point before four digits', '1.2345'],
    ['it-IT', 'three decimals', '12,345'],
    ['it-IT', 'a group of the wrong size before decimals', '12.34,50'],
    ['it-IT', 'a space for a group', '1 234'],
    ['hi-IN', 'groups of three above the thousands', '1,234,567'],
    ['fr-FR', 'an apostrophe for a group', "1'234"]
  ])('in %s refuses %s', (locale, _label, text) => {
    stubLocale(locale)

    expect(eurosToCents(text)).toBeNull()
  })
})

it('knows the most a price can hold', () => {
  expect(PRICE_CENTS_MAX).toBe(2_147_483_647)
})

describe('centsToEuros', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [50, '0.50'],
    [100, '1.00'],
    [1250, '12.50'],
    [123_456_789, '1,234,567.89'],
    [PRICE_CENTS_MAX, '21,474,836.47']
  ])('writes %i cents as %s', (cents, expected) => {
    expect(centsToEuros(cents)).toBe(expected)
  })

  it.each([
    ['en-US', '12,345.00'],
    ['it-IT', '12.345,00'],
    ['de-CH', "12'345.00"],
    ['fr-FR', `12${NARROW}345,00`],
    ['ar-EG', '12,345.00']
  ])('writes the separators of %s, always with two decimals', (locale, expected) => {
    stubLocale(locale)

    expect(centsToEuros(1_234_500)).toBe(expected)
  })

  it.each(['en-GB', 'en-US', 'it-IT', 'es-ES', 'de-DE', 'de-CH', 'fr-FR', 'hi-IN', 'ar-EG'])(
    'writes in %s what eurosToCents reads there, for every price in a spread',
    (locale) => {
      stubLocale(locale)

      for (const cents of [0, 1, 9, 10, 99, 100, 101, 1999, 100_000, 123_456, 1_234_567, 123_456_789, PRICE_CENTS_MAX]) {
        expect(eurosToCents(centsToEuros(cents))).toBe(cents)
      }
    }
  )

  it('takes the first locale of the browser that can be used', () => {
    stubLocale('en-US@posix', 'it-IT', 'en-GB')

    expect(centsToEuros(1250)).toBe('12,50')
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

  it.each([
    ['it-IT', `12.345,60${NBSP}€`],
    ['de-DE', `12.345,60${NBSP}€`],
    ['en-US', '€12,345.60']
  ])('writes an amount the way of %s', (locale, expected) => {
    stubLocale(locale)

    expect(formatEur(1_234_560)).toBe(expected)
  })
})

describe('formatMoney', () => {
  it('writes an amount in the currency it is given', () => {
    stubLocale('en-US')

    expect(formatMoney(1250, 'GBP')).toBe('£12.50')
    expect(formatMoney(1250, 'USD')).toBe('$12.50')
  })
})
