import { z } from 'zod'

/** The caps of the registrar's texts, as the service holds them (its `REGISTRAR_NAME_MAX` and `REGISTRAR_WEBSITE_URL_MAX`). */
export const REGISTRAR_NAME_MAX = 100
export const REGISTRAR_WEBSITE_URL_MAX = 2048

/**
 * An absolute `http` or `https` address, as the service reads it. Anything else would be a link that runs script (`javascript:`) or
 * goes nowhere (`mailto:` in a column of websites), and the service refuses it too. The form checks it, and so does the list before
 * it makes a link of what the service answered: a row written some other way must not become a script.
 */
export const isWebAddress = (text: string): boolean => {
  const url = URL.parse(text)

  return url !== null && (url.protocol === 'http:' || url.protocol === 'https:')
}

/**
 * The registrar form. The website may be left blank, which says "none": `websiteUrl` comes out as `null`, and `updateRegistrar` reads
 * a `null` as "clear the address".
 */
export const registrarSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the registrar name.')
    .max(REGISTRAR_NAME_MAX, `The name is at most ${String(REGISTRAR_NAME_MAX)} characters.`),
  websiteUrl: z
    .string()
    .trim()
    .max(REGISTRAR_WEBSITE_URL_MAX, `The address is at most ${String(REGISTRAR_WEBSITE_URL_MAX)} characters.`)
    .refine((text) => text === '' || isWebAddress(text), 'Enter an address that starts with http:// or https://.')
    .transform((text) => (text === '' ? null : text))
})

export type RegistrarFormInput = z.input<typeof registrarSchema>
export type RegistrarFormValues = z.output<typeof registrarSchema>
