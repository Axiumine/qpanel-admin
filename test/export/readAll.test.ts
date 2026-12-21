import { describe, expect, it, vi } from 'vitest'

import { EXPORT_PAGE_SIZE, readAll } from '@/export/readAll'

const rows = Array.from({ length: 250 }, (_, index) => index)
const paged = vi.fn(async ({ limit, offset }: { limit: number; offset: number }) => ({
  items: rows.slice(offset, offset + limit),
  total: rows.length
}))

describe('readAll', () => {
  it('reads page after page of the most the service answers, until it has as many rows as there are', async () => {
    await expect(readAll(paged)).resolves.toEqual(rows)

    expect(EXPORT_PAGE_SIZE).toBe(100)
    expect(paged.mock.calls.map(([paging]) => paging)).toEqual([
      { limit: 100, offset: 0 },
      { limit: 100, offset: 100 },
      { limit: 100, offset: 200 }
    ])
  })

  it('asks once for a list that is exactly one page', async () => {
    const read = vi.fn(async () => ({ items: rows.slice(0, 100), total: 100 }))

    await expect(readAll(read)).resolves.toHaveLength(100)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('stops at an empty page, should the rows have gone meanwhile', async () => {
    const read = vi.fn(async ({ offset }: { offset: number }) => ({ items: offset === 0 ? [1, 2] : [], total: 9 }))

    await expect(readAll(read)).resolves.toEqual([1, 2])
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('answers nothing for half a list: a page that cannot be read', async () => {
    const read = vi.fn(async ({ offset }: { offset: number }) => (offset === 0 ? { items: [1], total: 2 } : undefined))

    await expect(readAll(read)).resolves.toBeUndefined()
  })
})
