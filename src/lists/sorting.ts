/**
 * How every table is sorted: the columns the admin chose, in the order they apply, and what a press on a header does to them. No column
 * chosen is the table's default order, whatever that is: the service's for a list, the order the rows came in for a table sorted here.
 */
export type SortDirection = 'ASC' | 'DESC'

/** One column of a sort. `Field` is what the table names the column by. */
export interface SortKey<Field> {
  readonly field: Field
  readonly direction: SortDirection
}

/** The first key decides, the next one the rows the first leaves equal, and so on. A field is there once. Empty: the default order. */
export type SortOrder<Field> = readonly SortKey<Field>[]

/**
 * The sort after a press on a column's header.
 *
 * A plain press sorts by that column alone: ascending, then descending, then the default again. A column that was one of several starts
 * ascending. With `add` (Shift) the other columns stay: the pressed one joins at the end, ascending, then turns descending where it
 * is, then leaves.
 */
export const nextSort = <Field>(sort: SortOrder<Field>, field: Field, add: boolean): SortOrder<Field> => {
  const key = sort.find((candidate) => candidate.field === field)

  if (key === undefined) return [...(add ? sort : []), { field, direction: 'ASC' }]
  if (!add && sort.length > 1) return [{ field, direction: 'ASC' }]
  if (key.direction === 'ASC') return sort.map((candidate) => (candidate === key ? { field, direction: 'DESC' } : candidate))

  return sort.filter((candidate) => candidate !== key)
}
