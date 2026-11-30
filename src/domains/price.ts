import type { InvoiceFrequencyName } from '@/domains/frequency'
import { FREQUENCY_LABEL } from '@/domains/frequency'
import { formatEur } from '@/domains/money'
import { countOf } from '@/lib/format'

/** What an invoice costs and how often, for a person to read: `€120.00 annual`, `€10.00 monthly`, `€50.00 one-off`. */
export const priceText = (priceCents: number, frequency: InvoiceFrequencyName): string =>
  `${formatEur(priceCents)} ${FREQUENCY_LABEL[frequency].toLowerCase()}`

/** The days a client has to pay: `On receipt` for none, else `30 days`. */
export const termsText = (days: number): string => {
  if (days === 0) return 'On receipt'

  return countOf(days, 'day')
}

/** What a service that is invoiced on its own costs, how often, and when it is due: `€5.00 monthly, due in 30 days`, `€5.00 monthly, due on receipt`. */
export const billingText = (priceCents: number, frequency: InvoiceFrequencyName, termsDays: number): string =>
  `${priceText(priceCents, frequency)}, ${termsDays === 0 ? 'due on receipt' : `due in ${termsText(termsDays)}`}`

/** The billing line of a service, or `null` for one that is not invoiced on its own (the three are all set or all `null`). */
export const serviceBilling = (service: {
  readonly priceCents?: number | null
  readonly invoiceFrequency?: InvoiceFrequencyName | null
  readonly paymentTermsDays?: number | null
}): string | null => {
  const { priceCents, invoiceFrequency, paymentTermsDays } = service

  if (priceCents == null || invoiceFrequency == null || paymentTermsDays == null) return null

  return billingText(priceCents, invoiceFrequency, paymentTermsDays)
}
