import type { InvoiceFrequencyName } from '@/domains/frequency'
import { FREQUENCY_LABEL } from '@/domains/frequency'
import { formatEur } from '@/domains/money'

/** What an invoice costs and how often, for a person to read: `€120.00 annual`, `€10.00 monthly`, `€50.00 one-off`. */
export const priceText = (priceCents: number, frequency: InvoiceFrequencyName): string =>
  `${formatEur(priceCents)} ${FREQUENCY_LABEL[frequency].toLowerCase()}`

/** The days a client has to pay: `On receipt` for none, else `30 days`. */
export const termsText = (days: number): string => {
  if (days === 0) return 'On receipt'

  return `${String(days)} ${days === 1 ? 'day' : 'days'}`
}
