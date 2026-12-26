import { z } from 'zod'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { blankToNull, optionalText } from '@/lib/optional'

/** The caps of the datacenter's texts, as the service holds them (its `DATACENTER_*_MAX`). */
export const DATACENTER_NAME_MAX = 100
export const DATACENTER_REGION_MAX = 100
/** What the search of a GEO Region may ask for, as the service holds it (`GEO_SEARCH_MAX`). */
export const GEO_SEARCH_MAX = 200

/** What a datacenter with neither region is told. */
export const REGION_REQUIRED = 'Enter a region, or choose a GEO Region.'

/** A place OpenStreetMap knows. Only these three go to the service: what else an answer carries (`__typename`) is dropped. */
export const geoRegionSchema = z.object({ name: z.string(), latitude: z.number(), longitude: z.number() })

export type GeoRegion = z.output<typeof geoRegionSchema>

/**
 * The datacenter form, rule for rule what the service reads (its `src/modules/datacenter/input.mts`): the name trimmed, 1 to 100
 * characters; the provider one of the list kept in the settings, or none (`null`); the region and the notes trimmed, a blank one is
 * `null` (which `updateDatacenter` reads as "clear it");
 * a region, a GEO Region or both.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const datacenterSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter the datacenter name.')
      .max(DATACENTER_NAME_MAX, `The name is at most ${String(DATACENTER_NAME_MAX)} characters.`),
    idDatacenterProvider: z.string().transform(blankToNull),
    region: optionalText(DATACENTER_REGION_MAX),
    geoRegion: geoRegionSchema.nullable(),
    notes: optionalText(NOTE_BODY_MAX)
  })
  .refine((datacenter) => datacenter.region !== null || datacenter.geoRegion !== null, {
    message: REGION_REQUIRED,
    path: ['region']
  })

export type DatacenterFormInput = z.input<typeof datacenterSchema>
export type DatacenterFormValues = z.output<typeof datacenterSchema>
