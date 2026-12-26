import { locales } from '@/lib/locale'

/** The most a price can be: GraphQL's `Int` is 32 bits, and the price is held in cents. */
export const PRICE_CENTS_MAX = 2_147_483_647

/**
 * A number of cents as a price field holds it: the locale's way, always with two decimals (`1,234.50`, `1.234,50`), and with the digits
 * 0 to 9 whatever the locale's own are.
 */
export const centsToEuros = (cents: number): string =>
  new Intl.NumberFormat(locales(), { minimumFractionDigits: 2, maximumFractionDigits: 2, numberingSystem: 'latn' }).format(
    cents / 100
  )

/** How a person writes a number in a price field: the locale's separators, the digits 0 to 9, and every group written. */
const typedNumbers = (): Intl.NumberFormat =>
  new Intl.NumberFormat(locales(), { useGrouping: 'always', numberingSystem: 'latn' })

/** The locale's decimal separator and the one between its groups of digits. */
const separators = (): { readonly decimal: string; readonly group: string } => {
  // A number of four digits with a fraction has both.
  const parts = typedNumbers().formatToParts(1000.5)

  return {
    decimal: parts.find((part) => part.type === 'decimal')!.value,
    group: parts.find((part) => part.type === 'group')!.value
  }
}

/** The text with what a keyboard types for a group separator turned into the separator itself: a space, or an apostrophe. */
const withGroups = (text: string, group: string): string => {
  if (/\s/u.test(group)) return text.replace(/\s/gu, group)

  return /['’]/u.test(group) ? text.replace(/['’]/gu, group) : text
}

const isDigits = (text: string): boolean => /^\d+$/u.test(text)

/** The whole euros of a text that is digits alone, or digits grouped exactly as the locale groups them; `null` for anything else. */
const wholeEuros = (text: string, group: string): number | null => {
  const digits = text.replaceAll(group, '')

  if (!isDigits(digits)) return null

  const euros = Number(digits)

  return digits === text || typedNumbers().format(euros) === text ? euros : null
}

/**
 * The cents of a price typed in euros, or `null` when the text is not one (a sign, a currency symbol, a third decimal, groups of the
 * wrong size, or more than the column holds).
 *
 * The decimals, one or two, follow the locale's decimal separator, and the whole euros may be grouped as the locale groups them. A point
 * does for the decimal separator too where it cannot be anything else: after digits alone, with one or two digits behind it (`12.50` in
 * a locale that writes `12,50`, whose groups are of three). Whole arithmetic: `0.29` is 29 cents, not 28.999999999999996.
 */
export const eurosToCents = (text: string): number | null => {
  const { decimal, group } = separators()
  const typed = withGroups(text.trim(), group)
  // What stands before the decimals, the character that separates them, and one or two decimals.
  const match = /^(.+)(\D)(\d{1,2})$/u.exec(typed)
  let euros: number | null
  let fraction = ''

  if (match !== null && match[2] === decimal) {
    euros = wholeEuros(match[1]!, group)
    fraction = match[3]!
  } else if (match !== null && match[2] === '.' && isDigits(match[1]!)) {
    euros = Number(match[1])
    fraction = match[3]!
  } else {
    euros = wholeEuros(typed, group)
  }

  if (euros === null) return null

  const cents = euros * 100 + Number(fraction.padEnd(2, '0'))

  return cents <= PRICE_CENTS_MAX ? cents : null
}

/** A price for a person to read, in its currency with its symbol, the locale's way (`€1,234.50`, `1.234,50 €`, `US$12.00`). */
export const formatMoney = (cents: number, currency: string): string =>
  new Intl.NumberFormat(locales(), { style: 'currency', currency }).format(cents / 100)

/** A price in euro, the currency of every amount but a server's. */
export const formatEur = (cents: number): string => formatMoney(cents, 'EUR')
