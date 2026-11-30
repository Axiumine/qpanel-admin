import { countOf } from '@/lib/format'

export type ExpiryTone = 'expired' | 'soon' | 'ok'

export interface Expiry {
  readonly text: string
  readonly tone: ExpiryTone
}

/** A domain that expires within this many days is flagged as soon. */
export const SOON_DAYS = 30

/**
 * What a badge says of the days a domain has left, and how loudly: already expired (red), today or within 30 days (amber), later.
 * `daysToExpiry` is the service's: 0 on the day, negative once it has expired.
 */
export const expiryOf = (daysToExpiry: number): Expiry => {
  if (daysToExpiry < 0) return { text: `Expired ${countOf(-daysToExpiry, 'day')} ago`, tone: 'expired' }

  if (daysToExpiry === 0) return { text: 'Expires today', tone: 'soon' }

  return { text: countOf(daysToExpiry, 'day'), tone: daysToExpiry <= SOON_DAYS ? 'soon' : 'ok' }
}
