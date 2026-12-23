import { useEffect } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconChevronLeft, IconChevronRight } from '@/components/ui/icons'
import { hasNextPage, lastPageOf, rangeLabel } from '@/lists/listState'

interface PaginationProps {
  /** The page shown, from 1. */
  page: number
  /** How many rows it holds. */
  shown: number
  /** How many rows match in all. */
  total: number
  onPageChange: (page: number) => void
}

/**
 * Previous, next, and which rows these are. Page numbers are not offered: the service answers a page and a total, and the two
 * arrows are everything a list of this size needs.
 *
 * A page past the last one (its rows were deleted) has nothing to show and nothing says how to leave it: the last page that has rows
 * is asked for instead. Every paged list draws this component, so it is done here for all of them.
 */
export const Pagination = ({ page, shown, total, onPageChange }: PaginationProps) => {
  const last = lastPageOf(total)

  useEffect(() => {
    if (page > last) onPageChange(last)
  }, [page, last, onPageChange])

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4 text-sm">
      {/* No range for an empty page of a list that has rows: the page is being left, and `0–0 of 25` would be read out. */}
      <p aria-live="polite">{shown === 0 && total > 0 ? null : rangeLabel(page, shown, total)}</p>
      <div className="flex gap-2">
        <IconButton
          label="Previous page"
          disabled={page <= 1}
          onClick={() => {
            onPageChange(page - 1)
          }}
        >
          <IconChevronLeft />
        </IconButton>
        <IconButton
          label="Next page"
          disabled={!hasNextPage(page, total)}
          onClick={() => {
            onPageChange(page + 1)
          }}
        >
          <IconChevronRight />
        </IconButton>
      </div>
    </nav>
  )
}
