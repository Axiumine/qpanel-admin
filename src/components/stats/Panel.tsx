import type { ReactNode } from 'react'

/** One part of a statistics page: a heading and what is under it, named for a screen reader by the same words. */
export const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <section aria-label={title} className="flex flex-col gap-3 rounded-box border border-line bg-surface p-6">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
)
