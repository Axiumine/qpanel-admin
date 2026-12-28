import {
  isRepositoryUrl,
  isServiceUrl,
  isServiceVersion,
  SERVICE_URL_MAX_LENGTH,
  SERVICE_VERSION_MAX_LENGTH
} from '@axiumine/qpanel-common/catalogues/service'
import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { normalizeDomainName, normalizeServiceHost, normalizeSubdomainLabel } from '@/domains/dns'
import { ENVIRONMENTS } from '@/domains/environment'
import { INVOICE_FREQUENCIES } from '@/domains/frequency'
import { centsToEuros, eurosToCents } from '@/domains/money'
import { blankToNull, isBlankOr, optionalText } from '@/lib/optional'

/**
 * The domain, subdomain and service forms, rule for rule what the service reads (its `src/modules/{domain,subdomain,service}/input.mts`):
 * texts trimmed, a blank one is `null`, a name in its A-label form, a real calendar date, a price in whole cents, payment terms of 0 to
 * 365 days, a port of 1 to 65535.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`. What this file adds is a sentence
 * beside the field instead of one toast for the whole form.
 */

/** The longest payment term, in days (`payment_terms_days BETWEEN 0 AND 365`). */
export const PAYMENT_TERMS_MAX = 365

/** The highest TCP or UDP port. */
export const PORT_MAX = 65_535

/** The longest service name. */
export const SERVICE_NAME_MAX = 100

const DOMAIN_NAME_MESSAGE = 'Enter a domain name such as example.com or müller.de.'
const LAN_NAME_MESSAGE = 'Enter a name such as app.example.lan.'
const TERMS_MESSAGE = `Enter a whole number of days, 0 to ${String(PAYMENT_TERMS_MAX)}.`
const PORT_MESSAGE = `Enter a port from 1 to ${String(PORT_MAX)}.`
const FREQUENCY_MESSAGE = 'Choose how often it is invoiced.'
const HOST_MESSAGE = 'Enter localhost or an IP address, such as 10.0.0.5 or fd00::1.'
export const SERVICE_URL_MESSAGE = 'Enter an http or https address with no user name or password in it.'
export const SERVICE_VERSION_MESSAGE = 'Enter a version with no tab or other control character in it.'
export const REPOSITORY_URL_MESSAGE =
  'Enter an http, https or ssh address, or git@host:path, with no password in it, and no user name in an http or https one.'
const HOST_NEEDS_SERVER = 'Choose the server this address is on.'
const HOST_NEEDED = 'Enter the IP or localhost it listens on: a port on a server needs one.'

/** The first day a domain may expire on: PostgreSQL has no year 0, and no domain expires before the year 1000. */
const FIRST_DATE = '1000-01-01'

/**
 * True for a real calendar date written `YYYY-MM-DD`, from the year 1000: `2028-02-29`, not `2026-02-29`, `2026-13-01` or `2026-1-1`. The
 * date is read as JavaScript reads it and written back as ISO: it is a date when the two texts are the same, which only a ten-character
 * `YYYY-MM-DD` of a real day can be.
 */
export const isCalendarDate = (text: string): boolean => {
  const time = Date.parse(text)

  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === text && text >= FIRST_DATE
}

/** A whole number of days or a port as typed: digits only, so that `1e3`, `-1`, `+1` and `1.5` are not numbers here. */
const WHOLE_NUMBER = /^\d+$/u

/** A whole number as typed, from `min` to `max`, or `null`. */
export const wholeNumberBetween = (text: string, min: number, max: number): number | null => {
  if (!WHOLE_NUMBER.test(text)) return null

  const value = Number(text)

  return value >= min && value <= max ? value : null
}

/** Payment terms in days, 0 to 365, or `null`. */
const termsOf = (text: string): number | null => wholeNumberBetween(text, 0, PAYMENT_TERMS_MAX)

const frequencyField = z.enum(INVOICE_FREQUENCIES, FREQUENCY_MESSAGE)

/** The payment terms, typed: 0 to 365. Anything else says why on the field. */
const termsField = z
  .string()
  .trim()
  .transform((text, context) => {
    const days = termsOf(text)

    if (days === null) {
      context.addIssue(TERMS_MESSAGE)
      return z.NEVER
    }

    return days
  })

/** Why a price was refused, with an example written the locale's way. */
export const priceMessage = (): string => `Enter the price in euro, such as ${centsToEuros(1250)}.`

/** What the price field of a form says under it. */
export const priceHint = (): string => `The amount of each invoice, in euro: ${centsToEuros(1250)}.`

/** A price typed in euro, kept in cents (`eurosToCents` takes the spaces around it off). */
const priceField = z.string().transform((text, context) => {
  const cents = eurosToCents(text)

  if (cents === null) {
    context.addIssue(priceMessage())
    return z.NEVER
  }

  return cents
})

/** A port, typed: 1 to 65535, or nothing for a service with no port of its own. */
const portField = z
  .string()
  .trim()
  .transform((text, context) => {
    if (text === '') return null

    const port = wholeNumberBetween(text, 1, PORT_MAX)

    if (port === null) {
      context.addIssue(PORT_MESSAGE)
      return z.NEVER
    }

    return port
  })

/** The address a service listens on, typed: `localhost` or an IP address, or nothing. Anything else says why on the field. */
const hostField = z
  .string()
  .trim()
  .transform((text, context) => {
    if (text === '') return null

    const host = normalizeServiceHost(text)

    if (host === null) {
      context.addIssue(HOST_MESSAGE)
      return z.NEVER
    }

    return host
  })

/** An optional text of a service, trimmed, a blank one as `null`; `test` says whether the service takes it. */
const checkedField = (max: number, test: (text: string) => boolean, message: string) =>
  z
    .string()
    .trim()
    // In characters, as qpanel-common and PostgreSQL count them. Too long says only that: `test` refuses it as well.
    .refine((text) => [...text].length <= max, { error: `Use at most ${String(max)} characters.`, abort: true })
    .refine(isBlankOr(test), message)
    .transform(blankToNull)

/** A name a person typed, out in its A-label form. `missing` is said of a blank one, `refused` of one that is not a name. */
const nameField = (missing: string, refused: string) =>
  z
    .string()
    .trim()
    .min(1, missing)
    .transform((text, context) => {
      const name = normalizeDomainName(text)

      if (name === null) {
        context.addIssue(refused)
        return z.NEVER
      }

      return name
    })

/**
 * The domain form. `name` comes out in its A-label form and `price` as `priceCents`, so that the output is what `DomainInput` takes
 * (the form's own names are for a person: they type euros, not cents).
 */
export const domainSchema = z
  .object({
    name: nameField('Enter the domain name.', DOMAIN_NAME_MESSAGE),
    idRegistrar: z.string().min(1, 'Choose the registrar.'),
    idClient: z.string().min(1, 'Choose the client.'),
    expiresOn: z
      .string()
      .trim()
      .superRefine((text, context) => {
        if (text === '') context.addIssue('Enter the expiry date.')
        else if (!isCalendarDate(text)) context.addIssue('Enter a real date, YYYY-MM-DD.')
      }),
    price: priceField,
    invoiceFrequency: frequencyField,
    paymentTermsDays: termsField,
    autoRenew: z.boolean(),
    notes: optionalText(NOTE_BODY_MAX)
  })
  .transform(({ price, ...rest }) => ({ ...rest, priceCents: price }))

/** The form of a LAN website: a name by the same rule, the client it may belong to (`null` for none) and notes. */
export const lanDomainSchema = z.object({
  name: nameField('Enter the name.', LAN_NAME_MESSAGE),
  idClient: z.string().transform(blankToNull),
  notes: optionalText(NOTE_BODY_MAX)
})

export type LanDomainFormInput = z.input<typeof lanDomainSchema>
export type LanDomainFormValues = z.output<typeof lanDomainSchema>

export type DomainFormInput = z.input<typeof domainSchema>
export type DomainFormValues = z.output<typeof domainSchema>

/**
 * The form of a subdomain under the domain named `domainName` (an A-label): the label comes out in its A-label form, an empty
 * environment as `null`.
 */
export const subdomainSchema = (domainName: string) =>
  z.object({
    label: z
      .string()
      .trim()
      .min(1, 'Enter the label.')
      .transform((text, context) => {
        const label = normalizeSubdomainLabel(text, domainName)

        if (label === null) {
          context.addIssue('Enter a label such as staging or api.staging, or @ for the domain itself.')
          return z.NEVER
        }

        return label
      }),
    environment: z.enum(['', ...ENVIRONMENTS]).transform((value) => (value === '' ? null : value)),
    notes: optionalText(NOTE_BODY_MAX)
  })

export type SubdomainFormInput = z.input<ReturnType<typeof subdomainSchema>>
export type SubdomainFormValues = z.output<ReturnType<typeof subdomainSchema>>

/**
 * The form of a service. The server and the host are each optional (`null` for none), a host needs a server, and a server with a port
 * needs a host. The price, the frequency and the payment terms are one group (all set or none): `invoiced` says which, and the three
 * come out all `null` when it is off, whatever the hidden fields hold.
 */
export const serviceSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter the service name.')
      .max(SERVICE_NAME_MAX, `Use at most ${String(SERVICE_NAME_MAX)} characters.`),
    idServer: z.string().transform(blankToNull),
    host: hostField,
    port: portField,
    url: checkedField(SERVICE_URL_MAX_LENGTH, isServiceUrl, SERVICE_URL_MESSAGE),
    version: checkedField(SERVICE_VERSION_MAX_LENGTH, isServiceVersion, SERVICE_VERSION_MESSAGE),
    repositoryUrl: checkedField(SERVICE_URL_MAX_LENGTH, isRepositoryUrl, REPOSITORY_URL_MESSAGE),
    notes: optionalText(NOTE_BODY_MAX),
    invoiced: z.boolean(),
    price: z.string(),
    invoiceFrequency: frequencyField,
    paymentTermsDays: z.string().trim()
  })
  .transform((form, context) => {
    const { name, idServer, host, port, url, version, repositoryUrl, notes } = form
    const service = { name, idServer, host, port, url, version, repositoryUrl, notes }

    if (host !== null && idServer === null) context.addIssue({ code: 'custom', message: HOST_NEEDS_SERVER, path: ['idServer'] })
    // A port on a server is taken at an address: without one, nothing could tell that another service has it.
    if (host === null && idServer !== null && port !== null) {
      context.addIssue({ code: 'custom', message: HOST_NEEDED, path: ['host'] })
    }

    if (!form.invoiced) return { ...service, priceCents: null, invoiceFrequency: null, paymentTermsDays: null }

    const priceCents = eurosToCents(form.price)
    const paymentTermsDays = termsOf(form.paymentTermsDays)

    if (priceCents === null) context.addIssue({ code: 'custom', message: priceMessage(), path: ['price'] })

    if (paymentTermsDays === null) context.addIssue({ code: 'custom', message: TERMS_MESSAGE, path: ['paymentTermsDays'] })

    return { ...service, priceCents, invoiceFrequency: form.invoiceFrequency, paymentTermsDays }
  })

export type ServiceFormInput = z.input<typeof serviceSchema>
export type ServiceFormValues = z.output<typeof serviceSchema>
