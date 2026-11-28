/** The most a price can be: GraphQL's `Int` is 32 bits, and the price is held in cents. */
export const PRICE_CENTS_MAX = 2_147_483_647

/** Euros as a person types them: whole euros, then at most two decimals after a point or a comma (`12`, `12.5`, `12,50`). */
const EUROS = /^(\d+)(?:[.,](\d{1,2}))?$/u

/**
 * The cents of a price typed in euros, or `null` when the text is not one (a sign, a currency symbol, a thousands separator, a third
 * decimal, or more than the column holds). Whole arithmetic: `0.29` is 29 cents, not 28.999999999999996.
 */
export const eurosToCents = (text: string): number | null => {
  const match = EUROS.exec(text.trim())

  if (match === null) return null

  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))

  return cents <= PRICE_CENTS_MAX ? cents : null
}

/** The euros of a number of cents as a form field holds them, always with two decimals (`1250` is `12.50`). */
export const centsToEuros = (cents: number): string =>
  `${String(Math.floor(cents / 100))}.${String(cents % 100).padStart(2, '0')}`

const EUR = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' })

/** A price for a person to read, in euro with its symbol and thousands separators (`€1,234.50`). */
export const formatEur = (cents: number): string => EUR.format(cents / 100)
