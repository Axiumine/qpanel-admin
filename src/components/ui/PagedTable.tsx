import type { RowData } from '@tanstack/react-table'

import type { DataTableProps } from '@/components/ui/DataTable'
import { DataTable } from '@/components/ui/DataTable'
import { Pagination } from '@/components/ui/Pagination'

type PagedTableProps<Row extends RowData & { readonly id: string }, Field extends string> = Omit<
  DataTableProps<Row, Field>,
  'rows'
> & {
  /** The page the service answered: nothing is drawn until it has. */
  list: { readonly items: readonly Row[]; readonly total: number } | undefined
  /** What is said of a list with no rows at all: a page emptied by a delete is left at once (`Pagination`), so it says nothing. */
  empty: string
  page: number
  onPageChange: (page: number) => void
}

/** A list the service sorts and pages: the table of one page, what it says when that page is empty, and the way to the others. */
export const PagedTable = <Row extends RowData & { readonly id: string }, Field extends string>({
  list,
  empty,
  page,
  onPageChange,
  ...table
}: PagedTableProps<Row, Field>) =>
  list === undefined ? null : (
    <>
      <DataTable {...table} rows={list.items} />
      {list.total === 0 ? <p className="text-sm text-ink-muted">{empty}</p> : null}
      <Pagination page={page} shown={list.items.length} total={list.total} onPageChange={onPageChange} />
    </>
  )
