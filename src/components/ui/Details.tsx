import type { ReactNode } from 'react'

interface DetailListProps {
  /** A label and its value, a line each. No two lines share a label. */
  lines: readonly (readonly [string, ReactNode])[]
  /** Whether a value keeps its line breaks and its spaces, as a note does. */
  keepsLines?: boolean
}

/** Values with their labels, in as many columns as there is room for. */
export const DetailList = ({ lines, keepsLines = false }: DetailListProps) => (
  <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-6 gap-y-3">
    {lines.map(([label, value]) => (
      <div key={label}>
        <dt className="text-xs text-ink-muted">{label}</dt>
        <dd className={keepsLines ? 'text-sm break-words whitespace-pre-wrap' : 'text-sm break-words'}>{value}</dd>
      </div>
    ))}
  </dl>
)

/** A card of a page about one record: its heading, which names the region too, and its values. */
export const DetailsSection = ({ title, ...list }: DetailListProps & { title: string }) => (
  <section aria-label={title} className="rounded-box border border-line bg-surface p-6">
    <h2 className="mb-4 text-lg font-semibold">{title}</h2>
    <DetailList {...list} />
  </section>
)
