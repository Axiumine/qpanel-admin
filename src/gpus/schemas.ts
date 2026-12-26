import { z } from 'zod'

/** The longest name of a GPU model, as the service holds it (its `GPU_NAME_MAX`). */
export const GPU_NAME_MAX = 100

export const gpuSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter the GPU model name.')
    .max(GPU_NAME_MAX, `The name is at most ${String(GPU_NAME_MAX)} characters.`)
})

export type GpuFormValues = z.output<typeof gpuSchema>
