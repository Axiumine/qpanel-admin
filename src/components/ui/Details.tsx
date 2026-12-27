import type { ReactNode } from 'react'

interface DetailListProps {
  /** A label and its value, a line each, with an icon before the two of them if one is given. No two lines share a label. */
  lines: readonly (readonly [label: string, value: ReactNode, icon?: ReactNode])[]
  /** Whether a value keeps its line breaks and its spaces, as a note does. */
  keepsLines?: boolean
  /** Whether the values sit side by side, each as wide as it needs, and not in equal columns. */
  inRow?: boolean
}

/** Values with their labels, in as many columns as there is room for. */
export const DetailList = ({ lines, keepsLines = false, inRow = false }: DetailListProps) => (
  <dl
    className={
      inRow ? 'flex flex-wrap gap-x-8 gap-y-3' : 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-6 gap-y-3'
    }
  >
    {lines.map(([label, value, icon]) => (
      <div key={label} className={icon ? 'relative pl-8' : undefined}>
        <dt className="text-xs text-ink-muted">
          {/* Inside the term, as a `<dl>` takes nothing else beside one, and placed against the whole line. */}
          {icon ? <span className="absolute top-1/2 left-0 -translate-y-1/2 [&>svg]:size-5">{icon}</span> : null}
          {label}
        </dt>
        <dd className={keepsLines ? 'text-sm break-words whitespace-pre-wrap' : 'text-sm break-words'}>{value}</dd>
      </div>
    ))}
  </dl>
)

interface DetailsSectionProps extends DetailListProps {
  title: string
  /** Something at the side of the card, flush with its edges: under the values on a narrow screen. It brings its own border. */
  aside?: ReactNode
}

/** A card of a page about one record: its heading, which names the region too, and its values. */
export const DetailsSection = ({ title, aside, ...list }: DetailsSectionProps) => {
  const content = (
    <>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <DetailList {...list} />
    </>
  )

  return (
    <section
      aria-label={title}
      className={`rounded-box border border-line bg-surface ${aside ? 'flex flex-col overflow-hidden md:flex-row' : 'p-6'}`}
    >
      {aside ? (
        <>
          <div className="min-w-0 flex-1 p-6">{content}</div>
          {aside}
        </>
      ) : (
        content
      )}
    </section>
  )
}
