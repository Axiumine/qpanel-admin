import type { RowData, TableOptions } from '@tanstack/react-table'
import { createColumnHelper, flexRender, tableFeatures, useTable } from '@tanstack/react-table'

import type { ListSort } from '@/lists/listState'

/**
 * Empty on purpose. In TanStack Table v9 sorting, filtering and pagination are features a table registers, and this one registers
 * none because the service does all three: the table lays out the rows it is handed and cannot reorder, filter or cut them.
 */
const features = tableFeatures({})

/** The column helper of a row type, for a page to describe its columns with. */
export const columnHelper = <Row extends RowData>() => createColumnHelper<typeof features, Row>()

/** What `column.columns([...])` of the helper above answers, and what the table is given. */
export type TableColumns<Row extends RowData> = TableOptions<typeof features, Row>['columns']

/** A row of a table: the service's own id names it, so that a row that moves (a new sort) is the same element in its new place. */
interface TableRow {
  readonly id: string
}

interface DataTableProps<Row extends RowData & TableRow, Field extends string> {
  /** Names the table for a screen reader. */
  label: string
  columns: TableColumns<Row>
  rows: readonly Row[]
  /** The sort the service applied. */
  sort: ListSort<Field>
  /** Which columns can be sorted, by column id, and by what field of the service: a column that is not here has a plain header. */
  sortFields: Readonly<Partial<Record<string, Field>>>
  onSort: (field: Field) => void
}

const ARIA_SORT = { ASC: 'ascending', DESC: 'descending' } as const
const ARROW = { ASC: '▲', DESC: '▼' } as const

/**
 * A table of one page of rows. The headers of the columns in `sortFields` are buttons that ask for that sort, and say which way the
 * list is sorted (`aria-sort`, and an arrow for the eye); every other header is plain text, because a sort the service does not
 * offer must not be promised.
 */
export const DataTable = <Row extends RowData & TableRow, Field extends string>({
  label,
  columns,
  rows,
  sort,
  sortFields,
  onSort
}: DataTableProps<Row, Field>) => {
  const table = useTable({ features, data: rows as Row[], columns, getRowId: (row) => row.id })

  return (
    <div className="overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-label={label} className="w-full text-left text-sm">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const field = sortFields[header.column.id]
                const title = flexRender(header.column.columnDef.header, header.getContext())

                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={field === undefined ? undefined : field === sort.field ? ARIA_SORT[sort.direction] : 'none'}
                    className="border-b border-line px-3 py-2 font-semibold"
                  >
                    {field === undefined ? (
                      title
                    ) : (
                      <button
                        type="button"
                        className="inline-flex cursor-pointer items-center gap-1 font-semibold"
                        onClick={() => {
                          onSort(field)
                        }}
                      >
                        {title}
                        {field === sort.field ? <span aria-hidden="true">{ARROW[sort.direction]}</span> : null}
                      </button>
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-b-0">
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className="px-3 py-2 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
