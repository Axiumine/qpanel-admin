import type { SortDirection, SortOrder } from '@/lists/sorting'

/** What a row is ordered by in a column, `null` where the row has no value. Every value of a column is of one kind. */
export type SortValue = string | number | null

/**
 * Which of two values comes first in this direction. Numbers compare as numbers, and so do the runs of digits in a text (`9.6` before
 * `17.2`, `db2` before `db10`); text compares without regard to case. A missing value comes last in either direction.
 */
const compareValues = (first: SortValue, second: SortValue, direction: SortDirection): number => {
  if (first === null || second === null) return Number(first === null) - Number(second === null)

  const ascending =
    typeof first === 'number'
      ? first - Number(second)
      : first.localeCompare(String(second), 'en', { numeric: true, sensitivity: 'accent' })

  return direction === 'ASC' ? ascending : -ascending
}

/**
 * The rows of a table that is sorted in the browser, in a new list: by the first key of the sort, then by the next where that one finds
 * them equal. Rows that every key finds equal, and every row when there is no key, stay in the order they came in. `valueOf` is the
 * value of a row in the column a key names.
 */
export const sortRows = <Row, Field>(
  rows: readonly Row[],
  sort: SortOrder<Field>,
  valueOf: (row: Row, field: Field) => SortValue
): Row[] =>
  [...rows].sort((first, second) =>
    sort.reduce(
      (found, { field, direction }) => found || compareValues(valueOf(first, field), valueOf(second, field), direction),
      0
    )
  )
