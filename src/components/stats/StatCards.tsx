import type { ReactNode } from 'react'

import { formatNumber } from '@/lib/format'

/**
 * Headline figures, as a list of names and values. As many cards to a row as fit one wide enough for an amount in the millions, so
 * that a number is never broken across two lines.
 */
export const StatCards = ({ children }: { children: ReactNode }) => (
  <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">{children}</dl>
)

/** One headline figure: what it counts, and the number, written the locale's way. An amount comes written already. */
export const StatCard = ({ label, children }: { label: string; children: number | string }) => (
  <div className="rounded-box border border-line bg-surface p-4">
    <dt className="text-xs text-ink-muted">{label}</dt>
    <dd className="text-2xl font-semibold break-words">{typeof children === 'number' ? formatNumber(children) : children}</dd>
  </div>
)
