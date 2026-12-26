import type { ReactNode } from 'react'

import { FilterRow } from '@/components/ui/FilterRow'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { EMPTY_CELL, formatNumber } from '@/lib/format'
import type { RowFilterKind } from '@/lists/filters'
import type { SortValue } from '@/lists/sortRows'
import { useFilteredRows } from '@/lists/useFilteredRows'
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
  /** How a column is filtered, by its header: by a text it contains, unless said. */
  kinds?: Readonly<Partial<Record<string, RowFilterKind>>>
  rows: readonly FigureRow[]
  /** Lines under the rows that a sort never moves and no filter hides: a total. */
  totals?: readonly FigureRow[]
}

/** A value as a cell writes it: a number the locale's way. */
const written = (value: SortValue): SortValue => (typeof value === 'number' ? formatNumber(value) : value)

/** A row has a cell for each header. */
const valueOf = (row: FigureRow, column: number): SortValue => (row.cells[column] as FigureCell).value

/**
 * A small table that has all its rows, so it is sorted and filtered here: in the order it is given until a header is pressed, by any
 * column after that. Nothing to page, which is what `DataTable` is for.
 */
export const FigureTable = ({ label, headers, kinds = {}, rows, totals = [] }: FigureTableProps) => {
  const { filters, values, onFilter, filtered } = useFilteredRows(
    rows,
    Object.fromEntries(
      headers.map((header, column) => [header, { kind: kinds[header] ?? 'text', of: (row: FigureRow) => valueOf(row, column) }])
    )
  )
  const { sort, setSort, sorted } = useSortedRows(filtered, valueOf)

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
          <FilterRow
            columns={headers.map((header) => ({ key: header, label: header, filter: filters[header] }))}
            values={values}
            onFilter={onFilter}
          />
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
