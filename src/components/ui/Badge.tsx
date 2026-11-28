import type { ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'brand' | 'warning' | 'danger'

const TONE_CLASS: Record<BadgeTone, string> = {
  neutral: 'border border-line text-ink-muted',
  brand: 'bg-brand text-white',
  warning: 'bg-warning text-ink',
  danger: 'bg-danger text-white'
}

/** A short word or two about a row, in a pill: how soon a domain expires, where a subdomain runs. The colour is the tone, never the only signal. */
export const Badge = ({ tone, children }: { tone: BadgeTone; children: ReactNode }) => (
  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_CLASS[tone]}`}>
    {children}
  </span>
)
