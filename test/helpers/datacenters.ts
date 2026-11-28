/** A datacenter as `datacenters` answers it (the list's columns). */
export const datacenter = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `dc-${String(number)}`,
  name: `Datacenter ${String(number)}`,
  provider: `Provider ${String(number)}`,
  region: `region-${String(number)}`,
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
    datacenter: { ...datacenter(number), notes: `Notes ${String(number)}`, updatedAt: '2026-11-29T10:00:00.000Z', ...overrides }
  }
})

/** The answer of `datacenters` for a picker: the id and the name of each. */
export const datacenterOptionsPage = (items: readonly { id: string; name: string }[], total = items.length) => ({
  data: { datacenters: { total, items } }
})
