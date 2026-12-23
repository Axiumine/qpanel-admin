/** A server as `servers` answers it: a line of the table of a datacenter. */
export const serverRow = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `srv-${String(number)}`,
  name: `server-${String(number)}`,
  notes: null,
  publicIpv4: [],
  publicIpv6: [],
  privateIpv4: [],
  privateIpv6: [],
  floatingIps: [],
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `servers` for a datacenter: a page of rows and how many match in all. */
export const serversPage = (items: readonly unknown[], total = items.length) => ({ data: { servers: { total, items } } })

/** The answer of `servers` for a picker: `web-1`, `web-2`… each in `Falkenstein`. */
export const serverOptions = (names: readonly string[] = ['web-1', 'web-2'], total = names.length) => ({
  data: {
    servers: {
      total,
      items: names.map((name, index) => ({ id: `srv-${String(index + 1)}`, name, datacenterName: 'Falkenstein' }))
    }
  }
})
