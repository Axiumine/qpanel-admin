import { z } from 'zod'

/** The longest name of an ISO image, as the service holds it (its `ISO_IMAGE_NAME_MAX`). */
export const ISO_IMAGE_NAME_MAX = 100

export const isoImageSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the ISO image name.')
    .max(ISO_IMAGE_NAME_MAX, `The name is at most ${String(ISO_IMAGE_NAME_MAX)} characters.`)
})

export type IsoImageFormValues = z.output<typeof isoImageSchema>
