import { useState } from 'react'

import type { SortOrder } from '@/lists/sorting'
import type { SortValue } from '@/lists/sortRows'
import { sortRows } from '@/lists/sortRows'

/**
 * The state of a table that is sorted in the browser: the sort the admin chose (none at first) and the rows in that order. The rows it is
 * given are never moved: what else reads them finds them as they came.
 */
export const useSortedRows = <Row, Field>(rows: readonly Row[], valueOf: (row: Row, field: Field) => SortValue) => {
  const [sort, setSort] = useState<SortOrder<Field>>([])

  return { sort, setSort, sorted: sortRows(rows, sort, valueOf) }
}
