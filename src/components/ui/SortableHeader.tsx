import type { ReactNode } from 'react'

import { Tooltip } from '@/components/ui/Tooltip'
import type { SortOrder } from '@/lists/sorting'
import { nextSort } from '@/lists/sorting'

/** What the tooltip of every sortable header says. */
export const SORT_HINT = 'Click to sort by this column only. Shift+click to add it to the sort, reverse it or drop it.'

const ARIA_SORT = { ASC: 'ascending', DESC: 'descending' } as const
const ARROW = { ASC: '▲', DESC: '▼' } as const
/** The arrows of a column the table is not sorted by: it can be, either way. */
const UNSORTED = '↕'

interface SortableHeaderProps<Field> {
  /** What this column sorts by. */
  field: Field
  /** The sort of the table. */
  sort: SortOrder<Field>
  /** The sort the admin asks for with a press on the header. */
  onSort: (sort: SortOrder<Field>) => void
  /** Set on a column whose field an earlier column of the table has too: that one carries `aria-sort`, this one does not. */
  repeated?: boolean
  /** The classes of the cell. */
  className?: string
  /** The words of the header. */
  children: ReactNode
}

/**
 * The header of a column that can be sorted, in every table: a button that holds the header's words. A click (or Enter, or Space) sorts
 * by that column only; with Shift the column joins the sort (`nextSort`). The tooltip says both.
 *
 * Every header shows arrows, so that every column says it can be sorted: both ways while the table is not sorted by it, the one way it
 * is sorted afterwards, with its place in the sort when there is more than one; the button's name says the same in words.
 * `aria-sort` is on the column of the first key only, as the ARIA practices ask: a table has one.
 *
 * The button is `relative` so that the hidden words stay inside it, and `select-none` so that a Shift+click selects no text.
 */
export const SortableHeader = <Field,>({
  field,
  sort,
  onSort,
  repeated = false,
  className = 'px-3 py-2 font-semibold',
  children
}: SortableHeaderProps<Field>) => {
  const index = sort.findIndex((candidate) => candidate.field === field)
  const key = sort[index]
  const direction = key === undefined ? undefined : ARIA_SORT[key.direction]
  const several = sort.length > 1

  return (
    <th scope="col" aria-sort={index === 0 && !repeated ? direction : undefined} className={className}>
      <Tooltip text={SORT_HINT}>
        <button
          type="button"
          className="relative inline-flex cursor-pointer items-center gap-1 text-left font-semibold select-none"
          onClick={(event) => {
            onSort(nextSort(sort, field, event.shiftKey))
          }}
        >
          {children}
          {key === undefined ? (
            <span aria-hidden="true" className="text-ink-muted">
              {UNSORTED}
            </span>
          ) : (
            <>
              <span aria-hidden="true">
                {ARROW[key.direction]}
                {several ? <sup>{index + 1}</sup> : null}
              </span>
              <span className="sr-only">
                {`, sorted ${ARIA_SORT[key.direction]}`}
                {several ? `, priority ${String(index + 1)} of ${String(sort.length)}` : null}
              </span>
            </>
          )}
        </button>
      </Tooltip>
    </th>
  )
}
