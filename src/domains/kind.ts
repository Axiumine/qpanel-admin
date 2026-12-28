import type { InvoiceFrequencyName } from '@/domains/frequency'

/** What a public domain always has and a LAN website never does (ADR-111): the service's schema says nullable for both at once. */
interface PublicFields {
  idRegistrar: string
  registrarName: string
  idClient: string
  clientName: string
  expiresOn: string
  daysToExpiry: number
  priceCents: number
  invoiceFrequency: InvoiceFrequencyName
  paymentTermsDays: number
}

export type Public<Domain> = Omit<Domain, keyof PublicFields> & Pick<PublicFields, keyof Domain & keyof PublicFields>

/**
 * A domain the service answered as a public one (a list asked for no kind, or a row whose `kind` is `PUBLIC`), typed with what
 * that promises.
 */
export const asPublic = <Domain extends object>(domain: Domain): Public<Domain> => domain as unknown as Public<Domain>
