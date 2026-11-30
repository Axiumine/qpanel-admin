import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { optionalText } from '@/lib/optional'

/** The longest server name, as the service holds it (its `SERVER_NAME_MAX`). */
export const SERVER_NAME_MAX = 100

/**
 * The server form, rule for rule what the service reads (its `src/modules/server/input.mts`): the name trimmed, 1 to 100 characters; the
 * notes trimmed, a blank one `null` (which `updateServer` reads as "clear it"). Whether the datacenter has the name already is the
 * service's to say (`CONFLICT`).
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const serverSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the server name.')
    .max(SERVER_NAME_MAX, `The name is at most ${String(SERVER_NAME_MAX)} characters.`),
  notes: optionalText(NOTE_BODY_MAX)
})

export type ServerFormInput = z.input<typeof serverSchema>
export type ServerFormValues = z.output<typeof serverSchema>
