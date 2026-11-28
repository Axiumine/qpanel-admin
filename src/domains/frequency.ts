/** How often a priced item is invoiced: the service's `InvoiceFrequency`, in the order a picker lists it. */
export const INVOICE_FREQUENCIES = ['MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL', 'ONE_OFF'] as const

export type InvoiceFrequencyName = (typeof INVOICE_FREQUENCIES)[number]

/** The words for each frequency. A price is the amount of each invoice, so `€10.00` and "Monthly" read as 10 euro a month. */
export const FREQUENCY_LABEL: Record<InvoiceFrequencyName, string> = {
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  SEMIANNUAL: 'Every six months',
  ANNUAL: 'Annual',
  ONE_OFF: 'One-off'
}
