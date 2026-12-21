import type { InvoiceFrequencyName } from '@/domains/frequency'
import { FREQUENCY_LABEL } from '@/domains/frequency'
import { toCsv } from '@/export/csv'

/** A domain as the export reads it. */
export interface ExportedDomain {
  readonly name: string
  readonly unicodeName: string
  readonly registrarName: string
  readonly clientName: string
  readonly expiresOn: string
  readonly priceCents: number
  readonly invoiceFrequency: InvoiceFrequencyName
  readonly paymentTermsDays: number
  readonly autoRenew: boolean
  readonly notes?: string | null
}

const HEADER = [
  'Name',
  'Name (xn-- form)',
  'Registrar',
  'Client',
  'Expires on',
  'Price (EUR)',
  'Invoiced',
  'Days to pay',
  'Renews automatically',
  'Notes'
]

export const domainsCsv = (domains: readonly ExportedDomain[]): string =>
  toCsv(
    HEADER,
    domains.map((domain) => [
      domain.unicodeName,
      domain.name,
      domain.registrarName,
      domain.clientName,
      domain.expiresOn,
      // A point and two decimals whatever the locale, so that a spreadsheet and a program read the same number.
      (domain.priceCents / 100).toFixed(2),
      FREQUENCY_LABEL[domain.invoiceFrequency],
      String(domain.paymentTermsDays),
      domain.autoRenew ? 'Yes' : 'No',
      domain.notes ?? ''
    ])
  )
