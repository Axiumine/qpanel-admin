import type { BadgeTone } from '@/components/ui/Badge'
import { Badge } from '@/components/ui/Badge'
import type { ExpiryTone } from '@/domains/expiry'
import { expiryOf } from '@/domains/expiry'

const TONE: Record<ExpiryTone, BadgeTone> = { expired: 'danger', soon: 'warning', ok: 'neutral' }

/** How long a domain has left, as a badge: red once it has expired, amber from 30 days out, plain before that. */
export const ExpiryBadge = ({ daysToExpiry }: { daysToExpiry: number }) => {
  const expiry = expiryOf(daysToExpiry)

  return (
    <Badge tone={TONE[expiry.tone]} wraps>
      {expiry.text}
    </Badge>
  )
}
