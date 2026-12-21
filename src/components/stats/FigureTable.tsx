import type { ReactNode } from 'react'

import { SortableHeader } from '@/components/ui/SortableHeader'
import { EMPTY_CELL, formatNumber } from '@/lib/format'
import type { SortValue } from '@/lists/sortRows'
import { useSortedRows } from '@/lists/useSortedRows'

export interface FigureCell {
  /**
   * What the column is sorted by, and what the cell shows when it has no `content` (a number as the locale writes it); `null` for a value
   * the row does not have.
   */
  readonly value: SortValue
  /** What the cell shows instead of the value: a link, money written out. A cell with neither is a dash. */
  readonly content?: ReactNode
}

export interface FigureRow {
  /** Names the row among the others. */
  readonly key: string
  /** The cells, in the order of the headers. */
  readonly cells: readonly FigureCell[]
}

interface FigureTableProps {
  /** Names the table for a screen reader. */
  label: string
  headers: readonly string[]
  rows: readonly FigureRow[]
  /** Lines under the rows that a sort never moves: a total. */
  totals?: readonly FigureRow[]
}

/** A value as a cell writes it: a number the locale's way. */
const written = (value: SortValue): SortValue => (typeof value === 'number' ? formatNumber(value) : value)

/** A row has a cell for each header. */
const valueOf = (row: FigureRow, column: number): SortValue => (row.cells[column] as FigureCell).value

/**
 * A small table that has all its rows, so it is sorted here: in the order it is given until a header is pressed, by any column after
 * that. Nothing to page, which is what `DataTable` is for.
 */
export const FigureTable = ({ label, headers, rows, totals = [] }: FigureTableProps) => {
  const { sort, setSort, sorted } = useSortedRows(rows, valueOf)

  return (
    <div className="@container overflow-x-auto">
      <table aria-label={label} className="stacked w-full text-left text-sm">
        <thead>
          <tr className="border-b border-line">
            {headers.map((header, column) => (
              <SortableHeader key={header} field={column} sort={sort} onSort={setSort}>
                {header}
              </SortableHeader>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...sorted, ...totals].map((row) => (
            <tr key={row.key} className="border-b border-line last:border-b-0">
              {row.cells.map(({ content, value }, column) => (
                <td key={headers[column]} data-label={headers[column]} className="px-3 py-2">
                  {content ?? written(value) ?? EMPTY_CELL}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
