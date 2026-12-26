import { useEffect, useRef, useState } from 'react'

import type { FilterValue, FilterValues } from '@/lists/filters'
import type { SortOrder } from '@/lists/sorting'

/** How long the typing in a column filter has to pause before the service is asked. */
export const FILTER_DELAY_MS = 250

/**
 * The sort, the column filters and the page of a list the service sorts, filters and cuts: no column chosen, nothing typed and page
 * 1 at first. Another sort or filter starts again from the first page; a page turn keeps both.
 *
 * `filters` is what is typed, and `applied` what the service is asked with: the same once the typing has paused, the page going back
 * to the first one with it, so that one request says both.
 */
export const useSortedPaging = <Field>() => {
  const [sort, setSort] = useState<SortOrder<Field>>([])
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<FilterValues>({})
  const [applied, setApplied] = useState<FilterValues>({})
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(
    () => () => {
      clearTimeout(timer.current)
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, a list that never changes runs the effect once all the same
    []
  )

  const onSort = (next: SortOrder<Field>) => {
    setSort(next)
    setPage(1)
  }

  const onFilter = (column: string, value: FilterValue) => {
    const next = { ...filters, [column]: value }
    setFilters(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setApplied(next)
      setPage(1)
    }, FILTER_DELAY_MS)
  }

  return { sort, onSort, page, setPage, filters, applied, onFilter }
}
