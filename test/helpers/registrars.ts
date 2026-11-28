/** A registrar as `registrars` and `registrar` answer it. */
export const registrar = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `reg-${String(number)}`,
  name: `Registrar ${String(number)}`,
  websiteUrl: `https://registrar-${String(number)}.example.test`,
  iconDataUrl: null,
  createdAt: '2026-11-28T09:30:00.000Z',
  ...overrides
})

/** The answer of `registrars`: a page of rows and how many match in all. */
export const registrarsPage = (items: readonly unknown[], total = items.length) => ({
  data: { registrars: { total, items } }
})

/** `n` registrars numbered from `first`. */
export const registrarRows = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => registrar(first + index))

/** The smallest data URL an `<img>` accepts as an icon, as the service answers it. */
export const ICON_DATA_URL = 'data:image/png;base64,iVBORw0KGgo='
