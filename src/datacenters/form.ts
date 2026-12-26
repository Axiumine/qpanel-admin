import type { DatacenterFormInput, GeoRegion } from '@/datacenters/schemas'

/** The form of a datacenter that does not exist yet. */
export const EMPTY_DATACENTER: DatacenterFormInput = {
  name: '',
  idDatacenterProvider: '',
  region: '',
  geoRegion: null,
  notes: ''
}

/** What a saved datacenter puts in the form: a blank where it has no provider, region or notes. */
export const datacenterToFormInput = (datacenter: {
  readonly name: string
  readonly idDatacenterProvider?: string | null
  readonly region?: string | null
  readonly geoRegion?: GeoRegion | null
  readonly notes?: string | null
}): DatacenterFormInput => ({
  name: datacenter.name,
  idDatacenterProvider: datacenter.idDatacenterProvider ?? '',
  region: datacenter.region ?? '',
  geoRegion: datacenter.geoRegion ?? null,
  notes: datacenter.notes ?? ''
})
