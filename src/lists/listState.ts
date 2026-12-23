import { formatNumber } from '@/lib/format'

/**
 * How a list is paged. Its state lives in the component and not in the address: a list is a place to pick a row from, and the row's own
 * page is where the admin goes next. Search, sort (`useSortedPaging`) and page start again each time the list is opened.
 */
export const PAGE_SIZE = 25

/** The rows the service skips to reach this page. The first page is page 1. */
export const offsetOf = (page: number): number => (page - 1) * PAGE_SIZE

/** The line under a list: which rows are on the page, out of how many. `shown` is how many rows the page holds. */
export const rangeLabel = (page: number, shown: number, total: number): string => {
  const first = shown === 0 ? 0 : offsetOf(page) + 1

  return `${formatNumber(first)}–${formatNumber(offsetOf(page) + shown)} of ${formatNumber(total)}`
}

/** The last page that has rows. A list with none still has its first page. */
export const lastPageOf = (total: number): number => Math.max(1, Math.ceil(total / PAGE_SIZE))

/** Whether a page follows this one. */
export const hasNextPage = (page: number, total: number): boolean => page * PAGE_SIZE < total
