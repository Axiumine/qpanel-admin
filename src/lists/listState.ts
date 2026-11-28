/**
 * What every list page holds, and the three things it does with it.
 *
 * The state lives in the component and not in the address: a list is a place to pick a row from, and the row's own page is where the
 * admin goes next. Search, sort and page start again each time the list is opened.
 */
export const PAGE_SIZE = 25

export type SortDirection = 'ASC' | 'DESC'

export interface ListSort<Field extends string> {
  readonly field: Field
  readonly direction: SortDirection
}

/** The rows the service skips to reach this page. The first page is page 1. */
export const offsetOf = (page: number): number => (page - 1) * PAGE_SIZE

/**
 * A click on a sortable header. The column that is already the sort flips its direction; any other column becomes the sort,
 * ascending.
 */
export const toggleSort = <Field extends string>(sort: ListSort<Field>, field: Field): ListSort<Field> => {
  if (sort.field !== field) return { field, direction: 'ASC' }

  return { field, direction: sort.direction === 'ASC' ? 'DESC' : 'ASC' }
}

/** The line under a list: which rows are on the page, out of how many. `shown` is how many rows the page holds. */
export const rangeLabel = (page: number, shown: number, total: number): string => {
  const first = shown === 0 ? 0 : offsetOf(page) + 1

  return `${String(first)}–${String(offsetOf(page) + shown)} of ${String(total)}`
}

/** Whether a page follows this one. */
export const hasNextPage = (page: number, total: number): boolean => page * PAGE_SIZE < total
