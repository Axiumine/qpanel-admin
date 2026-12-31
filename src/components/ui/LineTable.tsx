import type { ReactNode } from 'react'
import { Fragment } from 'react'

import { StoredPassword } from '@/components/instances/StoredPassword'
import { FilterRow } from '@/components/ui/FilterRow'
import { OneLine } from '@/components/ui/OneLine'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { WideRow } from '@/components/ui/WideRow'
import type { EngineWords } from '@/instances/words'
import { PLAIN_WORDS } from '@/instances/words'
import { EMPTY_CELL } from '@/lib/format'
import type { RowFilterKind } from '@/lists/filters'
import type { SortValue } from '@/lists/sortRows'
import { useFilteredRows } from '@/lists/useFilteredRows'
import { useSortedRows } from '@/lists/useSortedRows'

/** A column of one table. */
export interface LineColumn<Row> {
  readonly header: string
  /** The classes that size its cells, where an ordinary share of the width (`SHARE_CLASS`) is not what it takes. */
  readonly sizing?: string
  /** What the column is sorted by, `null` where the row has no value. */
  readonly value: (row: Row) => SortValue
  /** How the column is filtered: by a text it contains, unless said. */
  readonly filter?: RowFilterKind
  /** What the filter reads where that is not `value`. */
  readonly filterValue?: (row: Row) => SortValue
  /** What the cell shows. */
  readonly cell: (row: Row) => ReactNode
}

// A line is one line: no cell wraps, and each cell cuts a text longer than its room. A narrow table draws smaller and closer.
const CELL_CLASS = 'px-2 py-2 align-middle whitespace-nowrap @3xl:px-3'
const HEADER_CLASS = 'border-b border-line px-2 py-2 font-semibold @3xl:px-3'
// A column of text takes a share of the width that the password and the buttons leave, whatever its longest text: that is what keeps
// every column in sight. `max-w-0` is what lets a cell be narrower than its text.
const SHARE_CLASS = 'w-[18%] max-w-0'
// As wide as the buttons, at the right edge of what is seen: they stay there should a table ever be wider than its room.
const ACTIONS_CLASS = 'sticky right-0 w-px border-l border-line bg-surface'

/** The password of a row, where one is stored: masked, and filtered and sorted by nothing but whether it is there. */
export const passwordColumn = <Row,>(
  secretIdOf: (row: Row) => string | null,
  nameOf: (row: Row) => string,
  /** What the column is called, and what each row's secret is called (the same, unless the rows are of several engines). */
  words: EngineWords = PLAIN_WORDS,
  wordsOf: (row: Row) => EngineWords = () => words
): LineColumn<Row> => ({
  header: words.secretLabel,
  // No share and no cut: the cell is as wide as the line of the password.
  sizing: '',
  // Those with none first, then those with a password stored.
  value: (row) => Number(secretIdOf(row) !== null),
  // Whether one is stored, which is all that is ever asked of a password here.
  filter: 'choice',
  filterValue: (row) => (secretIdOf(row) !== null ? 'Set' : 'Not set'),
  cell: (row) => <StoredPassword secretId={secretIdOf(row)} owner={nameOf(row)} words={wordsOf(row)} />
})

/** The notes column, only where some row has notes. */
export const notesColumns = <Row extends { readonly notes?: string | null }>(rows: readonly Row[]): LineColumn<Row>[] =>
  rows.some((row) => row.notes)
    ? [
        {
          header: 'Notes',
          value: (row) => row.notes || null,
          cell: (row) => (row.notes ? <OneLine className="italic">{row.notes}</OneLine> : EMPTY_CELL)
        }
      ]
    : []

interface LineProps<Row> {
  row: Row
  columns: readonly LineColumn<Row>[]
  /** The buttons of the row, in a table that has a column of them. */
  actions?: ReactNode
  /** What stands under the row, across the table, `null` for nothing. */
  panel?: ReactNode
}

/** One row on one line: its cells, its buttons, and under it what it has open. */
export const Line = <Row,>({ row, columns, actions, panel = null }: LineProps<Row>) => (
  <>
    <tr className="border-b border-line last:border-b-0">
      {columns.map(({ header, cell, sizing = SHARE_CLASS }, position) =>
        position === 0 ? (
          <th key={header} scope="row" data-label={header} className={`${CELL_CLASS} ${sizing} font-semibold`}>
            {cell(row)}
          </th>
        ) : (
          <td key={header} data-label={header} className={`${CELL_CLASS} ${sizing}`}>
            {cell(row)}
          </td>
        )
      )}
      {actions === undefined ? null : (
        <td className={`${CELL_CLASS} ${ACTIONS_CLASS}`}>
          <div className="flex gap-1">{actions}</div>
        </td>
      )}
    </tr>
    {panel === null ? null : <WideRow span={columns.length + Number(actions !== undefined)}>{panel}</WideRow>}
  </>
)

interface LineTableProps<Row extends { readonly id: string }> {
  /** Names the table for a screen reader. */
  label: string
  rows: readonly Row[]
  columns: readonly LineColumn<Row>[]
  /** How a row is drawn: a `Line`, or what renders one. */
  line: (row: Row) => ReactNode
  /** What stands in a row's place, across the table: its edit form. `null` for the row itself. */
  editor?: ((row: Row) => ReactNode) | undefined
  /** Set on a table whose lines have no button: it has no column of them. */
  withoutActions?: boolean
}

/**
 * A table of rows one line each, which has all its rows: every column sorts and filters them here, as every table does. The columns
 * share the width of the table, so that all of them are in sight: a text longer than its room is cut, and whole in its tooltip.
 */
export const LineTable = <Row extends { readonly id: string }>({
  label,
  rows,
  columns,
  line,
  editor,
  withoutActions = false
}: LineTableProps<Row>) => {
  const { filters, values, onFilter, filtered } = useFilteredRows(
    rows,
    Object.fromEntries(
      columns.map(({ header, value, filter = 'text', filterValue = value }) => [header, { kind: filter, of: filterValue }])
    ),
    (row) => (editor?.(row) ?? null) !== null
  )
  // The column a sort names may have gone since: the last note was removed.
  const { sort, setSort, sorted } = useSortedRows(
    filtered,
    (row, header: string) => columns.find((column) => column.header === header)?.value(row) ?? null
  )

  return (
    // `relative`: the hidden header text stays in the table's own scrolling area.
    <div className="@container relative overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-label={label} className="stacked w-full text-left text-xs @3xl:text-sm">
        <thead>
          <tr>
            {columns.map(({ header }) => (
              <SortableHeader key={header} field={header} sort={sort} onSort={setSort} className={HEADER_CLASS}>
                {header}
              </SortableHeader>
            ))}
            {withoutActions ? null : (
              <th scope="col" className={`${HEADER_CLASS} ${ACTIONS_CLASS}`}>
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
          <FilterRow
            columns={columns.map(({ header }) => ({ key: header, label: header, filter: filters[header] }))}
            values={values}
            onFilter={onFilter}
            {...(withoutActions ? {} : { end: `border-b ${ACTIONS_CLASS}` })}
          />
        </thead>
        <tbody>
          {sorted.map((row) => {
            const form = editor?.(row) ?? null

            return (
              <Fragment key={row.id}>
                {form === null ? line(row) : <WideRow span={columns.length + Number(!withoutActions)}>{form}</WideRow>}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
