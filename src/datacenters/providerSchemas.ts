import { z } from 'zod'

import { PASSWORD_MAX_BYTES, USERNAME_MAX } from '@/accounts/schemas'
import { optionalText } from '@/lib/optional'
import { isWebAddress } from '@/lib/webAddress'

/** The caps of the provider's texts, as the service holds them (its `DATACENTER_PROVIDER_NAME_MAX` and `REGISTRAR_WEBSITE_URL_MAX`). */
export const PROVIDER_NAME_MAX = 100
export const PROVIDER_WEBSITE_URL_MAX = 2048
/** What the color input starts on when a provider is given a color: the map's own (`--color-brand`). */
export const PROVIDER_COLOR_DEFAULT = '#2563eb'

/** A hex color as it is pasted: six digits or three, with or without the `#`. */
const HEX_COLOR = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i

/** The `#rrggbb` form of a typed or pasted hex color, or `null` when the text is not one. */
export const hexColor = (text: string): string | null => {
  const digits = HEX_COLOR.exec(text.trim())?.[1]
  if (digits === undefined) return null
  const long = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  return `#${long.toLowerCase()}`
}

/**
 * The datacenter provider form, rule for rule what the service reads (its `src/modules/datacenterProvider/input.mts`): only the
 * name is required; the website and the username trimmed, a blank one is `null` (which an update reads as "clear it").
 *
 * ⚠️ The password is write-only and kept exactly as typed. Empty means "no change" and is never sent as `''`
 * (`passwordVariables`).
 */
const fields = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the provider name.')
    .max(PROVIDER_NAME_MAX, `The name is at most ${String(PROVIDER_NAME_MAX)} characters.`),
  websiteUrl: z
    .string()
    .trim()
    .max(PROVIDER_WEBSITE_URL_MAX, `The address is at most ${String(PROVIDER_WEBSITE_URL_MAX)} characters.`)
    .refine((text) => text === '' || isWebAddress(text), 'Enter an address that starts with http:// or https://.')
    .transform((text) => (text === '' ? null : text)),
  username: optionalText(USERNAME_MAX),
  password: z
    .string()
    .refine((text) => new TextEncoder().encode(text).length <= PASSWORD_MAX_BYTES, 'The password is at most 64 KB.'),
  /** Whether the provider has a color of its own on the map: a color input cannot be empty, so the box says it. */
  ownColor: z.boolean(),
  color: z.string()
})

/** `color` comes out as `#rrggbb`, or `null` for none, which `updateDatacenterProvider` reads as "clear it". */
export const datacenterProviderSchema = fields.transform(({ ownColor, color, ...values }, context) => {
  if (!ownColor) return { ...values, color: null }
  const hex = hexColor(color)
  if (hex === null) {
    context.addIssue({ code: 'custom', path: ['color'], message: 'Enter a hex color, such as #2563eb.' })
    return z.NEVER
  }
  return { ...values, color: hex }
})

export type DatacenterProviderFormInput = z.input<typeof datacenterProviderSchema>
export type DatacenterProviderFormValues = z.output<typeof datacenterProviderSchema>
