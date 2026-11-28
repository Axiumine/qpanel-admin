import type { DatacenterFormInput } from '@/datacenters/schemas'

/** The form of a datacenter that does not exist yet. */
export const EMPTY_DATACENTER: DatacenterFormInput = { name: '', provider: '', region: '', notes: '' }

/** What a saved datacenter puts in the form: a blank where it has no provider, region or notes. */
export const datacenterToFormInput = (datacenter: {
  readonly name: string
  readonly provider?: string | null
  readonly region?: string | null
  readonly notes?: string | null
}): DatacenterFormInput => ({
  name: datacenter.name,
  provider: datacenter.provider ?? '',
  region: datacenter.region ?? '',
  notes: datacenter.notes ?? ''
})
