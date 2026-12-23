import { locales } from '@/lib/locale'

/** A number as the locale writes it (`1,234,567`, `1.234.567`). For quantities only: a port, a version or an id stays as it is. */
export const formatNumber = (value: number): string => new Intl.NumberFormat(locales()).format(value)

/**
 * The day of an ISO 8601 UTC timestamp, or of a `YYYY-MM-DD` day, as the locale writes a date in digits (`28/11/2026`, `11/28/2026`,
 * `28.11.2026`). Digits only, so that no month name in another language appears among the English words, and always the UTC day: it
 * reads the same in every time zone.
 */
export const dayOf = (timestamp: string): string =>
  new Intl.DateTimeFormat(locales(), { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(
    new Date(timestamp)
  )

/** An ISO 8601 UTC timestamp to the second, as the audit log shows it, in the locale's way and marked UTC (`28/11/2026, 09:30:05 UTC`). */
export const momentOf = (timestamp: string): string => {
  const moment = new Intl.DateTimeFormat(locales(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'UTC'
  }).format(new Date(timestamp))

  return `${moment} UTC`
}

/** How many of a thing there are, in words: `1 domain`, `0 domains`. The noun takes an `s` for every number but one. */
export const countOf = (count: number, noun: string): string => `${formatNumber(count)} ${count === 1 ? noun : `${noun}s`}`

/** What a table cell or a detail line shows for a value the row does not have. */
export const EMPTY_CELL = '—'

/** A point on the globe as `latitude, longitude`, to four decimals (about ten metres). */
export const coordinatesOf = ({ latitude, longitude }: { readonly latitude: number; readonly longitude: number }): string =>
  `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
