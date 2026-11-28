import { z } from 'zod'

import { EMAIL_MAX_LENGTH, EMAIL_SHAPE } from '@/auth/schemas'
import { normalizeIban } from '@/clients/iban'

/**
 * The client form, rule for rule what the service reads (its `src/modules/client/fields.mts`): every text trimmed, a blank one is `null`,
 * the caps are the service's, an email has the admin table's shape and is stored in lower case, a country code is two letters stored in
 * upper case, an IBAN is stored without spaces in upper case once its mod-97 check passes. The Italian codes are free text with a cap:
 * a foreign client has none of them, so no checksum is asked.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`. What this file adds is a sentence
 * beside the field instead of one sentence for the whole form.
 */
const blankToNull = (text: string): string | null => (text === '' ? null : text)

const isBlankOr = (test: (text: string) => boolean) => (text: string) => text === '' || test(text)

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${String(max)} characters.`)
    .transform(blankToNull)

const EMAIL_MESSAGE = 'Enter a valid email address.'

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH, EMAIL_MESSAGE)
  .refine(
    isBlankOr((text) => EMAIL_SHAPE.test(text)),
    EMAIL_MESSAGE
  )
  .transform(blankToNull)

/** ISO 3166-1 alpha-2: two letters. Whether the code is assigned is not checked, as the service does not check it. */
const COUNTRY_CODE = /^[A-Za-z]{2}$/u

const optionalCountryCode = z
  .string()
  .trim()
  .refine(
    isBlankOr((text) => COUNTRY_CODE.test(text)),
    'Enter a two-letter country code, such as IT.'
  )
  .transform((text) => blankToNull(text.toUpperCase()))

/** The service caps what is typed at 64 characters, spaces included, before it normalises it. */
const IBAN_INPUT_MAX = 64
const IBAN_MESSAGE = 'Enter a valid IBAN.'

const optionalIban = z
  .string()
  .trim()
  .max(IBAN_INPUT_MAX, IBAN_MESSAGE)
  .refine(
    isBlankOr((text) => normalizeIban(text) !== null),
    IBAN_MESSAGE
  )
  .transform((text) => (text === '' ? null : normalizeIban(text)))

export const LEGAL_NAME_MAX = 200

export const clientSchema = z.object({
  legalName: z
    .string()
    .trim()
    .min(1, 'Enter the legal name.')
    .max(LEGAL_NAME_MAX, `Use at most ${String(LEGAL_NAME_MAX)} characters.`),
  tradingName: optionalText(200),
  vatNumber: optionalText(32),
  taxCode: optionalText(32),
  addressLine: optionalText(200),
  postalCode: optionalText(20),
  city: optionalText(100),
  province: optionalText(100),
  countryCode: optionalCountryCode,
  email: optionalEmail,
  phone: optionalText(40),
  pec: optionalEmail,
  contactName: optionalText(200),
  contactPhone: optionalText(40),
  contactEmail: optionalEmail,
  billingEmail: optionalEmail,
  sdiCode: optionalText(16),
  iban: optionalIban,
  billingAddressLine: optionalText(200),
  billingPostalCode: optionalText(20),
  billingCity: optionalText(100),
  billingProvince: optionalText(100),
  billingCountryCode: optionalCountryCode
})

export type ClientFormInput = z.input<typeof clientSchema>
export type ClientFormValues = z.output<typeof clientSchema>

/** The body of a note, trimmed, 1 to 10000 characters, as the service holds it. */
export const NOTE_BODY_MAX = 10_000

export const noteSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write something first.')
    .max(NOTE_BODY_MAX, `A note is at most ${String(NOTE_BODY_MAX)} characters.`)
})

export type NoteFormInput = z.input<typeof noteSchema>
export type NoteFormValues = z.output<typeof noteSchema>
