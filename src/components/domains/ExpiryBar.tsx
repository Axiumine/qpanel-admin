import { expiryShare } from '@/domains/expiry'

/** The share of a year a domain has left, as a green bar. */
export const ExpiryBar = ({ daysToExpiry }: { daysToExpiry: number }) => {
  const share = expiryShare(daysToExpiry)

  return (
    <span
      role="meter"
      aria-label="Share of a year left"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={share}
      title={`${String(share)}% of a year left`}
      className="block h-2 w-16 shrink-0 overflow-hidden rounded-full bg-line"
    >
      <span className="block h-full bg-success" style={{ width: `${String(share)}%` }} />
    </span>
  )
}
