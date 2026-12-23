import { describe, expect, it } from 'vitest'

import { hasNextPage, lastPageOf, offsetOf, PAGE_SIZE, rangeLabel } from '@/lists/listState'

describe('PAGE_SIZE', () => {
  it('is 25 rows', () => {
    expect(PAGE_SIZE).toBe(25)
  })
})

describe('offsetOf', () => {
  it.each([
    [1, 0],
    [2, 25],
    [10, 225]
  ])('skips %i pages of rows to reach page %i', (page, offset) => {
    expect(offsetOf(page)).toBe(offset)
  })
})

describe('rangeLabel', () => {
  it('counts from the first row of a page to its last', () => {
    expect(rangeLabel(1, 25, 60)).toBe('1–25 of 60')
    expect(rangeLabel(2, 25, 60)).toBe('26–50 of 60')
    expect(rangeLabel(3, 10, 60)).toBe('51–60 of 60')
  })

  it('says 0–0 of an empty list, and of a page with no rows', () => {
    expect(rangeLabel(1, 0, 0)).toBe('0–0 of 0')
    expect(rangeLabel(1, 1, 1)).toBe('1–1 of 1')
  })
})

describe('hasNextPage', () => {
  it('is true while rows are left after this page', () => {
    expect(hasNextPage(1, 26)).toBe(true)
    expect(hasNextPage(2, 51)).toBe(true)
  })

  it('is false on the last page, whether it is full or not', () => {
    expect(hasNextPage(1, 25)).toBe(false)
    expect(hasNextPage(1, 0)).toBe(false)
    expect(hasNextPage(3, 60)).toBe(false)
  })
})

describe('lastPageOf', () => {
  it.each([
    [0, 1],
    [1, 1],
    [25, 1],
    [26, 2],
    [60, 3]
  ])('puts the last of %i rows on page %i', (total, page) => {
    expect(lastPageOf(total)).toBe(page)
  })
})
