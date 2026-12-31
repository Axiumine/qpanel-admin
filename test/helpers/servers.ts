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
  cpuCount: null,
  ramGb: null,
  disks: [],
  raidGroups: [],
  isoImage: null,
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

/** The hardware of a server as the edit form reads it: nothing known of the machine unless `overrides` says. */
export const serverHardware = (number = 1, overrides: Record<string, unknown> = {}) => ({
  data: {
    server: {
      id: `srv-${String(number)}`,
      createdAt: '2026-11-28T09:30:00.000Z',
      publicReverseDns: [],
      model: null,
      cpuKind: 'VIRTUAL',
      cpuModel: null,
      cpuCount: null,
      cpuCores: null,
      cpuThreads: null,
      networkCards: [],
      ramGb: null,
      disks: [],
      raidGroups: [],
      gpus: [],
      monthlyPriceCents: null,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: null,
      isoImage: null,
      ...overrides
    }
  }
})

/** An ISO image as `isoImages` answers it. */
export const isoImage = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `iso-${String(number)}`,
  name: `image-${String(number)}`,
  imageDataUrl: null,
  ...overrides
})

/** The answer of `isoImages`, for the settings and for a picker alike. */
export const isoImagesPage = (items: readonly unknown[] = [isoImage(1), isoImage(2)], total = items.length) => ({
  data: { isoImages: { total, items } }
})

/** A GPU model as `gpus` answers it. */
export const gpuModel = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `gpu-${String(number)}`,
  name: `model-${String(number)}`,
  ...overrides
})

/** The answer of `gpus`, for the settings and for a picker alike. */
export const gpusPage = (items: readonly unknown[] = [gpuModel(1), gpuModel(2)], total = items.length) => ({
  data: { gpus: { total, items } }
})
