import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { optionalText } from '@/lib/optional'

/** The caps of the datacenter's texts, as the service holds them (its `DATACENTER_*_MAX`). */
export const DATACENTER_NAME_MAX = 100
export const DATACENTER_PROVIDER_MAX = 100
export const DATACENTER_REGION_MAX = 100

/**
 * The datacenter form, rule for rule what the service reads (its `src/modules/datacenter/input.mts`): the name trimmed, 1 to 100
 * characters; the provider, the region and the notes trimmed, a blank one is `null` (which `updateDatacenter` reads as "clear it").
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const datacenterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the datacenter name.')
    .max(DATACENTER_NAME_MAX, `The name is at most ${String(DATACENTER_NAME_MAX)} characters.`),
  provider: optionalText(DATACENTER_PROVIDER_MAX),
  region: optionalText(DATACENTER_REGION_MAX),
  notes: optionalText(NOTE_BODY_MAX)
})

export type DatacenterFormInput = z.input<typeof datacenterSchema>
export type DatacenterFormValues = z.output<typeof datacenterSchema>
