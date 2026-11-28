/**
 * The day of an ISO 8601 UTC timestamp, as the services print them (`2026-11-28T09:30:00.000Z` becomes `2026-11-28`).
 *
 * The date part and nothing else, on purpose: it reads the same in every locale and time zone, which a `toLocaleDateString` does not,
 * and an admin who wants the hour opens the row.
 */
export const dayOf = (timestamp: string): string => timestamp.slice(0, 10)

/** An ISO 8601 UTC timestamp to the second, as the audit log shows it (`2026-11-28T09:30:05.123Z` becomes `2026-11-28 09:30:05 UTC`). */
export const momentOf = (timestamp: string): string => `${dayOf(timestamp)} ${timestamp.slice(11, 19)} UTC`

/** What a table cell or a detail line shows for a value the row does not have. */
export const EMPTY_CELL = '—'
