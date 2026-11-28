/**
 * Every field of a client a page shows, with the words it shows it in, in four groups. The form renders its inputs from this list, the
 * detail page its lines, and a test keeps the list and the `Client` query's selection in step: a field added here and not asked for
 * (or asked for and not listed) is a test that fails, not a blank line.
 *
 * The Italian terms keep an English label and carry the Italian name in the hint: `pec` is the Italian certified email, `sdiCode` the
 * e-invoicing recipient code, `taxCode` the codice fiscale, `vatNumber` the partita IVA.
 */
export type ClientFieldName =
  | 'legalName'
  | 'tradingName'
  | 'vatNumber'
  | 'taxCode'
  | 'addressLine'
  | 'postalCode'
  | 'city'
  | 'province'
  | 'countryCode'
  | 'email'
  | 'phone'
  | 'pec'
  | 'contactName'
  | 'contactPhone'
  | 'contactEmail'
  | 'billingEmail'
  | 'sdiCode'
  | 'iban'
  | 'billingAddressLine'
  | 'billingPostalCode'
  | 'billingCity'
  | 'billingProvince'
  | 'billingCountryCode'

export interface ClientFieldSpec {
  readonly name: ClientFieldName
  readonly label: string
  readonly hint: string | undefined
  /** The `type` of the input: it picks the keyboard on a phone, and nothing more (the form checks the value itself). */
  readonly type: 'text' | 'email' | 'tel'
}

export interface ClientFieldGroup {
  readonly title: string
  readonly fields: readonly ClientFieldSpec[]
}

const text = (name: ClientFieldName, label: string, hint?: string): ClientFieldSpec => ({ name, label, hint, type: 'text' })
const email = (name: ClientFieldName, label: string, hint?: string): ClientFieldSpec => ({ name, label, hint, type: 'email' })
const phone = (name: ClientFieldName, label: string): ClientFieldSpec => ({ name, label, hint: undefined, type: 'tel' })

const COUNTRY_HINT = 'Two letters (ISO 3166-1), such as IT.'

export const CLIENT_FIELD_GROUPS: readonly ClientFieldGroup[] = [
  {
    title: 'Identity',
    fields: [
      text('legalName', 'Legal name', 'Required.'),
      text('tradingName', 'Trading name', 'The name the client trades under, when it is not the legal name.'),
      text('vatNumber', 'VAT number', 'VAT number (partita IVA). Leave it empty for a foreign client.'),
      text('taxCode', 'Tax code', 'Tax code (codice fiscale).')
    ]
  },
  {
    title: 'Address',
    fields: [
      text('addressLine', 'Address'),
      text('postalCode', 'Postal code'),
      text('city', 'City'),
      text('province', 'Province', 'An Italian client writes the two-letter code.'),
      text('countryCode', 'Country code', COUNTRY_HINT)
    ]
  },
  {
    title: 'Contacts',
    fields: [
      email('email', 'Email'),
      phone('phone', 'Phone'),
      email('pec', 'Certified email (PEC)', 'Italian certified email (PEC).'),
      text('contactName', 'Contact name', 'The person to talk to.'),
      phone('contactPhone', 'Contact phone'),
      email('contactEmail', 'Contact email')
    ]
  },
  {
    title: 'Billing',
    fields: [
      email('billingEmail', 'Billing email', 'Where invoices go.'),
      text('sdiCode', 'SDI code', 'SDI code (e-invoicing): the Italian recipient code.'),
      text('iban', 'IBAN', 'Spaces are ignored.'),
      text('billingAddressLine', 'Billing address', 'Only when it differs from the address.'),
      text('billingPostalCode', 'Billing postal code'),
      text('billingCity', 'Billing city'),
      text('billingProvince', 'Billing province'),
      text('billingCountryCode', 'Billing country code', COUNTRY_HINT)
    ]
  }
]

/** Every field name, in the order the groups list them. */
export const CLIENT_FIELD_NAMES: readonly ClientFieldName[] = CLIENT_FIELD_GROUPS.flatMap((group) =>
  group.fields.map((field) => field.name)
)
