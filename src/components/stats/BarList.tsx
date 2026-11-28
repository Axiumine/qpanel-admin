export interface Bar {
  /** What the bar measures. It names the bar, so no two bars of a list have the same one. */
  readonly label: string
  /** What its length shows. */
  readonly value: number
  /** The figure as it is read, beside the label. */
  readonly text: string
}

/** The length of a bar, in percent of the longest one. A list of zeros has no length to share. */
const shareOf = (value: number, max: number): number => (max === 0 ? 0 : (value / max) * 100)

/**
 * A small bar chart of one measure: a line for each bar, its label and its figure in text, and a bar whose length compares it to the
 * longest. The bar is for the eye only (`aria-hidden`): everything it shows is in the text beside it.
 */
export const BarList = ({ label, bars }: { label: string; bars: readonly Bar[] }) => {
  const max = Math.max(...bars.map((bar) => bar.value))

  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {bars.map((bar) => (
        <li key={bar.label} className="flex flex-col gap-1 text-sm">
          <div className="flex flex-wrap justify-between gap-x-4">
            <span className="font-medium break-all">{bar.label}</span>
            <span>{bar.text}</span>
          </div>
          <div aria-hidden="true" className="h-2 bg-canvas">
            <div className="h-2 rounded-r-[4px] bg-brand" style={{ width: `${String(shareOf(bar.value, max))}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
