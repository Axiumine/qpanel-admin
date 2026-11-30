import { useState } from 'react'

import type { SortOrder } from '@/lists/sorting'

/**
 * The sort and the page of a list the service sorts and cuts: no column chosen and page 1 at first. Another sort starts again from the
 * first page; a page turn keeps the sort.
 */
export const useSortedPaging = <Field>() => {
  const [sort, setSort] = useState<SortOrder<Field>>([])
  const [page, setPage] = useState(1)

  const onSort = (next: SortOrder<Field>) => {
    setSort(next)
    setPage(1)
  }

  return { sort, onSort, page, setPage }
}
