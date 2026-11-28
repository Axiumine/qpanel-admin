import type { ReactNode } from 'react'

/**
 * Headline figures, as a list of names and values. As many cards to a row as fit one wide enough for an amount in the millions, so
 * that a number is never broken across two lines.
 */
export const StatCards = ({ children }: { children: ReactNode }) => (
  <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">{children}</dl>
)

/** One headline figure: what it counts, and the number. */
export const StatCard = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="rounded-box border border-line bg-surface p-4">
    <dt className="text-xs text-ink-muted">{label}</dt>
    <dd className="text-2xl font-semibold break-words">{children}</dd>
  </div>
)
