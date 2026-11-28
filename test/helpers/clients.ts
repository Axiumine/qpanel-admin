/** A client as `clients` answers it: the columns of the list. */
export const clientRow = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `cli-${String(number)}`,
  legalName: `Client ${String(number)} S.r.l.`,
  tradingName: `Trading ${String(number)}`,
  city: `City ${String(number)}`,
  email: `client-${String(number)}@example.test`,
  archivedAt: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `clients`: a page of rows and how many match in all. */
export const clientsPage = (items: readonly unknown[], total = items.length) => ({
  data: { clients: { total, items } }
})

/** `count` clients numbered from `first`. */
export const clientRows = (first: number, count: number) => Array.from({ length: count }, (_, index) => clientRow(first + index))

/** A note as `client` answers it. */
export const note = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `note-${String(number)}`,
  body: `Note ${String(number)}`,
  createdAt: '2026-11-28T09:30:00.000Z',
  updatedAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** Every field of a client that the form writes, filled in: what `client` answers for a client that is complete. */
export const FULL_FIELDS = {
  legalName: 'Acme S.r.l.',
  tradingName: 'Acme',
  vatNumber: 'IT01234567890',
  taxCode: 'RSSMRA80A01H501U',
  addressLine: 'Via Roma 1',
  postalCode: '00100',
  city: 'Roma',
  province: 'RM',
  countryCode: 'IT',
  email: 'info@acme.example.test',
  phone: '+39 06 1234567',
  pec: 'acme@pec.example.test',
  contactName: 'Mario Rossi',
  contactPhone: '+39 333 1234567',
  contactEmail: 'mario@acme.example.test',
  billingEmail: 'billing@acme.example.test',
  sdiCode: 'ABC1234',
  iban: 'IT60X0542811101000000123456',
  billingAddressLine: 'Via Milano 2',
  billingPostalCode: '20100',
  billingCity: 'Milano',
  billingProvince: 'MI',
  billingCountryCode: 'IT'
} as const

/** The fields that are optional, every one of them empty: what `client` answers for a client created with a name and nothing else. */
export const EMPTY_FIELDS = Object.fromEntries(Object.keys(FULL_FIELDS).map((name) => [name, null])) as Record<
  keyof typeof FULL_FIELDS,
  null
>

/** A client as `client(id)` answers it. */
export const savedClient = (overrides: Record<string, unknown> = {}) => ({
  id: 'cli-1',
  ...FULL_FIELDS,
  archivedAt: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
  notes: [],
  domains: [],
  ...overrides
})

/** The answer of `client`. */
export const clientReply = (overrides: Record<string, unknown> = {}) => ({ data: { client: savedClient(overrides) } })
