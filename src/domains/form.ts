import { normalizeDomainName } from '@/domains/dns'
import { centsToEuros } from '@/domains/money'
import type { DomainFormInput, LanDomainFormInput, ServiceFormInput, SubdomainFormInput } from '@/domains/schemas'

/** The form of a domain that does not exist yet: a year, on the service's own defaults (annual invoice, 30 days to pay, no auto-renew). */
export const EMPTY_DOMAIN: DomainFormInput = {
  name: '',
  idRegistrar: '',
  idClient: '',
  expiresOn: '',
  price: '',
  invoiceFrequency: 'ANNUAL',
  paymentTermsDays: '30',
  autoRenew: false,
  notes: ''
}

/**
 * The saved name as the form can take it back: the readable (Unicode) form when the form's own rule reads it as the saved name,
 * the stored `xn--` form otherwise. A name can be saved by typing that form although the readable one is refused (a middle dot,
 * an emoji), and filled with the readable one it could not be saved again, or could be saved as another name.
 */
const editableName = ({ name, unicodeName }: { readonly name: string; readonly unicodeName: string }): string =>
  normalizeDomainName(unicodeName) === name ? unicodeName : name

/**
 * What a saved domain puts in the form: the name as a person reads it where that can be saved (`editableName`), the price in
 * euro, a blank where it has no notes.
 */
export const domainToFormInput = (domain: {
  readonly name: string
  readonly unicodeName: string
  readonly idRegistrar: string
  readonly idClient: string
  readonly expiresOn: string
  readonly priceCents: number
  readonly invoiceFrequency: DomainFormInput['invoiceFrequency']
  readonly paymentTermsDays: number
  readonly autoRenew: boolean
  readonly notes?: string | null
}): DomainFormInput => ({
  name: editableName(domain),
  idRegistrar: domain.idRegistrar,
  idClient: domain.idClient,
  expiresOn: domain.expiresOn,
  price: centsToEuros(domain.priceCents),
  invoiceFrequency: domain.invoiceFrequency,
  paymentTermsDays: String(domain.paymentTermsDays),
  autoRenew: domain.autoRenew,
  notes: domain.notes ?? ''
})

/** The form of a LAN website that does not exist yet: it belongs to no client until one is chosen. */
export const EMPTY_LAN_DOMAIN: LanDomainFormInput = { name: '', idClient: '', notes: '' }

/** What a saved LAN website puts in the form: the name as `domainToFormInput` writes it, a blank for no client and no notes. */
export const lanDomainToFormInput = (website: {
  readonly name: string
  readonly unicodeName: string
  readonly idClient?: string | null
  readonly notes?: string | null
}): LanDomainFormInput => ({
  name: editableName(website),
  idClient: website.idClient ?? '',
  notes: website.notes ?? ''
})

/** The form of a subdomain that does not exist yet. */
export const EMPTY_SUBDOMAIN: SubdomainFormInput = { label: '', environment: '', notes: '' }

/** What a saved subdomain puts in the form: the label as it is saved, a blank where it has no environment or notes. */
export const subdomainToFormInput = (subdomain: {
  readonly label: string
  readonly environment?: SubdomainFormInput['environment'] | null
  readonly notes?: string | null
}): SubdomainFormInput => ({
  label: subdomain.label,
  environment: subdomain.environment ?? '',
  notes: subdomain.notes ?? ''
})

/** The form of a service that does not exist yet: no port, not invoiced on its own, the billing group on the service's defaults. */
export const EMPTY_SERVICE: ServiceFormInput = {
  name: '',
  idServer: '',
  host: '',
  port: '',
  url: '',
  version: '',
  repositoryUrl: '',
  notes: '',
  invoiced: false,
  price: '',
  invoiceFrequency: 'ANNUAL',
  paymentTermsDays: '30'
}

/**
 * What a saved service puts in the form. A service with no price is not invoiced on its own: the group is off, and the fields
 * behind it start on the defaults.
 */
export const serviceToFormInput = (service: {
  readonly name: string
  readonly idServer?: string | null
  readonly host?: string | null
  readonly port?: number | null
  readonly url?: string | null
  readonly version?: string | null
  readonly repositoryUrl?: string | null
  readonly notes?: string | null
  readonly priceCents?: number | null
  readonly invoiceFrequency?: ServiceFormInput['invoiceFrequency'] | null
  readonly paymentTermsDays?: number | null
}): ServiceFormInput => ({
  name: service.name,
  idServer: service.idServer ?? '',
  host: service.host ?? '',
  port: service.port == null ? '' : String(service.port),
  url: service.url ?? '',
  version: service.version ?? '',
  repositoryUrl: service.repositoryUrl ?? '',
  notes: service.notes ?? '',
  invoiced: service.priceCents != null,
  price: service.priceCents == null ? EMPTY_SERVICE.price : centsToEuros(service.priceCents),
  invoiceFrequency: service.invoiceFrequency ?? EMPTY_SERVICE.invoiceFrequency,
  paymentTermsDays: service.paymentTermsDays == null ? EMPTY_SERVICE.paymentTermsDays : String(service.paymentTermsDays)
})
