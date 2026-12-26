import { useState } from 'react'

import type { ColumnFilter, FilterValue, FilterValues, RowFilterKind } from '@/lists/filters'
import { choicesOf, MONEY_FILTER, NUMBER_FILTER, rowPasses, TEXT_FILTER, textOf } from '@/lists/filters'
import type { SortValue } from '@/lists/sortRows'

/** How one column of a table that has all its rows is filtered. */
export interface RowFilter<Row> {
  readonly kind: RowFilterKind
  /** What the row holds in the column: a text, a number (cents for money), or `null` for nothing. */
  readonly of: (row: Row) => SortValue
}

const FIXED_FILTERS = { text: TEXT_FILTER, number: NUMBER_FILTER, money: MONEY_FILTER } as const

/**
 * The state of the column filters of a table that filters in the browser: what is typed (nothing at first) and the rows that pass it
 * all, in the order they came. A row `keep` answers `true` for stays whatever is typed: one that holds an open form, which would
 * otherwise be lost.
 */
export const useFilteredRows = <Row>(
  rows: readonly Row[],
  columns: Readonly<Record<string, RowFilter<Row>>>,
  keep?: (row: Row) => boolean
) => {
  const [values, setValues] = useState<FilterValues>({})

  const onFilter = (column: string, value: FilterValue) => {
    setValues({ ...values, [column]: value })
  }

  const entries = Object.entries(columns)
  const filters: Readonly<Record<string, ColumnFilter>> = Object.fromEntries(
    entries.map(([column, { kind, of }]) => [
      column,
      kind === 'choice' ? choicesOf(rows.map(of), textOf(values[column])) : FIXED_FILTERS[kind]
    ])
  )
  const filtered = rows.filter(
    (row) => keep?.(row) === true || entries.every(([column, { kind, of }]) => rowPasses(kind, of(row), values[column]))
  )

  return { filters, values, onFilter, filtered }
}
