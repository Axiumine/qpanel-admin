/** A datacenter as `datacenters` answers it (the list's columns). */
export const datacenter = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `dc-${String(number)}`,
  name: `Datacenter ${String(number)}`,
  idDatacenterProvider: `prov-${String(number)}`,
  providerName: `Provider ${String(number)}`,
  region: `region-${String(number)}`,
  geoRegion: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `datacenters`: a page of rows and how many match in all. */
export const datacentersPage = (items: readonly unknown[], total = items.length) => ({
  data: { datacenters: { total, items } }
})

/** `n` datacenters numbered from `first`. */
export const datacenterRows = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => datacenter(first + index))

/** The answer of `datacenter`: one row with every field. */
export const datacenterDetail = (number: number, overrides: Record<string, unknown> = {}) => ({
  data: {
    datacenter: {
      ...datacenter(number),
      notes: `Notes ${String(number)}`,
      mapView: null,
      updatedAt: '2026-11-29T10:00:00.000Z',
      ...overrides
    }
  }
})

/** The answer of `datacenters` for a picker: the id and the name of each. */
export const datacenterOptionsPage = (items: readonly { id: string; name: string }[], total = items.length) => ({
  data: { datacenters: { total, items } }
})

/** A place OpenStreetMap knows, as `geoRegionSearch` answers it. */
export const geoPlace = (number: number) => ({
  name: `Town ${String(number)}, Country`,
  latitude: 45 + number,
  longitude: 9 + number
})

/** A datacenter on the map, as `datacenterMap` answers it. */
export const mapLocation = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `dc-${String(number)}`,
  name: `Datacenter ${String(number)}`,
  idDatacenterProvider: `prov-${String(number)}`,
  providerName: `Provider ${String(number)}`,
  providerColor: null,
  geoRegion: geoPlace(number),
  servers: [],
  ...overrides
})

/** The answer of `datacenterMap`: the view it was left at (none by default) and the datacenters on it. */
export const datacenterMap = (view: unknown = null, locations: readonly unknown[] = []) => ({
  data: { datacenterMap: { view, locations } }
})

/** A datacenter provider as `datacenterProviders` answers it (the list's columns). */
export const datacenterProvider = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `prov-${String(number)}`,
  name: `Provider ${String(number)}`,
  websiteUrl: `https://provider-${String(number)}.example`,
  username: `user-${String(number)}`,
  secretId: `secret-${String(number)}`,
  logoDataUrl: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `datacenterProviders`, for the list and for a picker: a page of rows and how many match in all. */
export const datacenterProvidersPage = (items: readonly unknown[], total = items.length) => ({
  data: { datacenterProviders: { total, items } }
})

/** The answer of `datacenterProvider`: what the edit form starts from. */
export const datacenterProviderDetail = (number: number, overrides: Record<string, unknown> = {}) => ({
  data: {
    datacenterProvider: {
      id: `prov-${String(number)}`,
      name: `Provider ${String(number)}`,
      websiteUrl: `https://provider-${String(number)}.example`,
      username: `user-${String(number)}`,
      secretId: `secret-${String(number)}`,
      logoDataUrl: null,
      color: null,
      ...overrides
    }
  }
})

/** The answer of `datacenterProviders` asked for the logos: the id and the logo of each. */
export const providerLogosPage = (items: readonly { id: string; logoDataUrl: string | null; color?: string | null }[]) => ({
  data: { datacenterProviders: { items } }
})
