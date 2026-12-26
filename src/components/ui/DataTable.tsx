import type { RowData, TableOptions } from '@tanstack/react-table'
import { createColumnHelper, flexRender, tableFeatures, useTable } from '@tanstack/react-table'

import { FilterRow } from '@/components/ui/FilterRow'
import { SortableHeader } from '@/components/ui/SortableHeader'
import type { ColumnFilter, FilterValue, FilterValues } from '@/lists/filters'
import type { SortOrder } from '@/lists/sorting'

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

// A narrow table draws smaller and closer, so that every column stays in sight; the box around the table is its measure. Narrower
// still, it is stacked (`styles.css`): each cell then says its column by `data-label`.
const HEADER_CLASS = 'border-b border-line px-2 py-2 font-semibold @3xl:px-3'

export interface DataTableProps<Row extends RowData & TableRow, Field extends string> {
  /** Names the table for a screen reader. */
  label: string
  columns: TableColumns<Row>
  rows: readonly Row[]
  /** The sort the page asks the service for. */
  sort: SortOrder<Field>
  /** Which columns can be sorted, by column id, and by what field of the service: every column but one of buttons is here. */
  sortFields: Readonly<Partial<Record<string, Field>>>
  onSort: (sort: SortOrder<Field>) => void
  /** How each column is filtered, by column id: every column but one of buttons is here. */
  filters: Readonly<Partial<Record<string, ColumnFilter>>>
  /** What is typed in the filters. */
  values: FilterValues
  onFilter: (column: string, value: FilterValue) => void
}

/**
 * A table of one page of rows. The headers of the columns in `sortFields` are `SortableHeader`s, which ask for a sort and say how the
 * list is sorted, and under them is the row of the columns' filters (`FilterRow`). The only other column a table has is the one of its buttons, which there is nothing to sort by: its header is for a
 * screen reader alone, so that every header seen has its arrows. Two columns may sort by one field: both say so, and the first of them
 * carries `aria-sort`.
 */
export const DataTable = <Row extends RowData & TableRow, Field extends string>({
  label,
  columns,
  rows,
  sort,
  sortFields,
  onSort,
  filters,
  values,
  onFilter
}: DataTableProps<Row, Field>) => {
  const table = useTable({ features, data: rows as Row[], columns, getRowId: (row) => row.id })

  return (
    <div className="@container overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-label={label} className="stacked w-full text-left text-xs @3xl:text-sm">
        <thead>
          {table.getHeaderGroups().map((group) => {
            const fields = group.headers.map((header) => sortFields[header.column.id])

            return (
              <tr key={group.id}>
                {group.headers.map((header, position) => {
                  const field = fields[position]
                  const title = flexRender(header.column.columnDef.header, header.getContext())

                  return field === undefined ? (
                    <th key={header.id} scope="col" className={HEADER_CLASS}>
                      <span className="sr-only">{title}</span>
                    </th>
                  ) : (
                    <SortableHeader
                      key={header.id}
                      field={field}
                      sort={sort}
                      onSort={onSort}
                      repeated={fields.indexOf(field) < position}
                      className={HEADER_CLASS}
                    >
                      {title}
                    </SortableHeader>
                  )
                })}
              </tr>
            )
          })}
          <FilterRow
            columns={table
              .getHeaderGroups()
              .flatMap((group) => group.headers)
              .map(({ column }) => ({ key: column.id, label: String(column.columnDef.header), filter: filters[column.id] }))}
            values={values}
            onFilter={onFilter}
          />
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-b-0">
              {row.getAllCells().map((cell) => {
                // ⚠️ Called, not mounted as `flexRender` does: it takes a function for a component, and a page that builds its columns as
                // it renders hands over new ones each time, so every cell would be mounted again and the focus on its button lost. A
                // cell function therefore holds no hook.
                const draw = cell.column.columnDef.cell

                return (
                  <td
                    key={cell.id}
                    // The column of buttons has no name to show: its header is not a text.
                    data-label={sortFields[cell.column.id] === undefined ? undefined : String(cell.column.columnDef.header)}
                    className="px-2 py-2 align-middle @3xl:px-3"
                  >
                    {typeof draw === 'function' ? draw(cell.getContext()) : draw}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
