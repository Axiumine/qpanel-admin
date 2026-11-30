import { IconButton } from '@/components/ui/IconButton'
import { IconChevronLeft, IconChevronRight } from '@/components/ui/icons'
import { hasNextPage, rangeLabel } from '@/lists/listState'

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
 */
export const Pagination = ({ page, shown, total, onPageChange }: PaginationProps) => (
  <nav aria-label="Pagination" className="flex items-center justify-between gap-4 text-sm">
    <p aria-live="polite">{rangeLabel(page, shown, total)}</p>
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
