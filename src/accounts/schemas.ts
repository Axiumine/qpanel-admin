import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import type { EngineName } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'
import { blankToNull, isBlankOr, optionalText } from '@/lib/optional'

/** The caps of the account's texts, as the service holds them (its `DB_ACCOUNT_*_MAX`). */
export const USERNAME_MAX = 128
export const AUTH_DATABASE_MAX = 64
export const HOST_PATTERN_MAX = 255

/** The most a password is, in UTF-8 bytes (qpanel-common's `MAX_SECRET_PLAINTEXT_BYTES`, which this bundle may not import). */
export const PASSWORD_MAX_BYTES = 65_536

/** What MySQL's host part is made of: letters, digits, and `. : / % _ -`. A quote or a space is refused by the service as well. */
const HOST_PATTERN = /^[A-Za-z0-9._:%/-]+$/u

/**
 * The account form, rule for rule what the service reads (its `src/modules/dbAccount/input.mts`): the username trimmed, 1 to 128
 * characters; the authentication database MongoDB's and the host part MySQL's (any other engine gets `null`, whatever a hidden field
 * holds); notes trimmed, a blank one `null`. The roles are not a field: the form keeps them as a list of its own. The sentences say the
 * engine's words (`ENGINE_WORDS`): a Qdrant account has a key name and an API key.
 *
 * ⚠️ **The password is write-only and is kept exactly as typed**: no trim, not even a blank-only one is refused (a password may be a
 * space). Empty means "no change" and is never sent as `''`: the service refuses an empty password. See `passwordVariables`.
 */
export const accountSchema = (engine: EngineName) => {
  const { name, secret } = ENGINE_WORDS[engine]

  return z.object({
    username: z
      .string()
      .trim()
      .min(1, `Enter the ${name}.`)
      .max(USERNAME_MAX, `The ${name} is at most ${String(USERNAME_MAX)} characters.`),
    authDatabase: engine === 'MONGODB' ? optionalText(AUTH_DATABASE_MAX) : z.string().transform(() => null),
    hostPattern:
      engine === 'MYSQL'
        ? z
            .string()
            .trim()
            .max(HOST_PATTERN_MAX, `Use at most ${String(HOST_PATTERN_MAX)} characters.`)
            .refine(
              isBlankOr((text) => HOST_PATTERN.test(text)),
              'Use letters, digits and . : / % _ - only.'
            )
            .transform(blankToNull)
        : z.string().transform(() => null),
    password: z
      .string()
      .refine((text) => new TextEncoder().encode(text).length <= PASSWORD_MAX_BYTES, `The ${secret} is at most 64 KB.`),
    notes: optionalText(NOTE_BODY_MAX)
  })
}

export type AccountFormInput = z.input<ReturnType<typeof accountSchema>>
export type AccountFormValues = z.output<ReturnType<typeof accountSchema>>

/**
 * What the password is, in the one place that decides it: "Remove password" pressed is `null` (which removes the stored one), whatever
 * the hidden field holds; otherwise a typed password is the new one; none typed leaves the key out, which leaves the stored one alone.
 */
export const passwordVariables = (password: string, removing: boolean): { password?: string | null } => {
  if (removing) return { password: null }

  return password === '' ? {} : { password }
}
