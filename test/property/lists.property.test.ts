import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { expiryOf } from '@/domains/expiry'
import { formatNumber } from '@/lib/format'
import { hasNextPage, offsetOf, PAGE_SIZE, rangeLabel } from '@/lists/listState'
import { nextSort, type SortOrder } from '@/lists/sorting'
import { sortRows, type SortValue } from '@/lists/sortRows'

const FIELDS = ['name', 'size', 'port'] as const

type Field = (typeof FIELDS)[number]

const presses = fc.array(fc.record({ field: fc.constantFrom(...FIELDS), add: fc.boolean() }), { maxLength: 12 })

const sortOf = (list: readonly { field: Field; add: boolean }[]): SortOrder<Field> =>
  list.reduce<SortOrder<Field>>((sort, { field, add }) => nextSort(sort, field, add), [])

const words = fc.constantFrom('', 'a', 'A', 'b', 'é', 'db2', 'db10', 'db 2', '9.6', '17.2', '007', '7')
const orNull = <Value>(values: fc.Arbitrary<Value>) => fc.option(values, { nil: null })

/** Every value of a column is of one kind. */
const row = fc.record({ name: orNull(words), size: orNull(fc.integer({ min: -5, max: 5 })), port: orNull(words) })
const rows = fc.array(row, { maxLength: 12 })

const valueOf = (item: Record<Field, SortValue>, field: Field): SortValue => item[field]

describe('presses on the headers', () => {
  it('never put a column twice in the sort, and a plain press leaves one at most', async () => {
    await fc.assert(
      fc.property(presses, fc.constantFrom(...FIELDS), (list, field) => {
        const sort = sortOf(list)

        expect(new Set(sort.map((key) => key.field)).size).toBe(sort.length)
        expect(nextSort(sort, field, false).length).toBeLessThanOrEqual(1)
      })
    )
  })

  it('come back to the default order after three plain ones on a column not yet sorted', async () => {
    await fc.assert(
      fc.property(fc.constantFrom(...FIELDS), (field) => {
        expect(nextSort(nextSort(nextSort([], field, false), field, false), field, false)).toEqual([])
      })
    )
  })
})

describe('sorted rows', () => {
  it('are the same rows in a new list, sorted once and for all', async () => {
    await fc.assert(
      fc.property(rows, presses, (list, pressed) => {
        const before = [...list]
        const sort = sortOf(pressed)
        const sorted = sortRows(list, sort, valueOf)

        expect(list).toEqual(before)
        expect(sorted).not.toBe(list)
        expect(sorted).toHaveLength(list.length)
        expect(new Set(sorted)).toEqual(new Set(list))
        expect(sortRows(sorted, sort, valueOf)).toEqual(sorted)
        if (sort.length === 0) expect(sorted).toEqual(list)
      })
    )
  })

  it('put missing values last in either direction, and numbers by size', async () => {
    await fc.assert(
      fc.property(rows, fc.constantFrom('ASC' as const, 'DESC' as const), (list, direction) => {
        const sizes = sortRows(list, [{ field: 'size' as const, direction }], valueOf).map((item) => item.size)
        const present = sizes.filter((size) => size !== null)

        expect(sizes.slice(0, present.length)).toEqual(present)
        expect(present).toEqual([...present].sort((a, b) => (direction === 'ASC' ? a - b : b - a)))
      })
    )
  })

  it('keep the order they came in where every key finds them equal', async () => {
    await fc.assert(
      fc.property(rows, presses, (list, pressed) => {
        const numbered = list.map((item, index) => ({ ...item, name: null, port: null, size: null, index }))
        const sorted = sortRows(numbered, sortOf(pressed), (item, field) => item[field])

        expect(sorted.map((item) => item.index)).toEqual(numbered.map((item) => item.index))
      })
    )
  })
})

describe('pages', () => {
  it('cover every row of a list once, with a next page exactly while rows remain', async () => {
    await fc.assert(
      fc.property(fc.nat(2000), (total) => {
        let page = 1
        let covered = 0

        for (;;) {
          const shown = Math.min(PAGE_SIZE, total - offsetOf(page))

          expect(offsetOf(page)).toBe(covered)
          expect(rangeLabel(page, shown, total).endsWith(` of ${formatNumber(total)}`)).toBe(true)
          covered += shown
          if (!hasNextPage(page, total)) break
          page += 1
        }

        expect(covered).toBe(total)
        expect(page).toBe(Math.max(1, Math.ceil(total / PAGE_SIZE)))
      })
    )
  })
})

describe('the expiry badge', () => {
  const RANK = { ok: 0, soon: 1, expired: 2 }

  it('is never louder for a domain with more days left', async () => {
    const days = fc.integer({ min: -400, max: 400 })

    await fc.assert(
      fc.property(days, days, (first, second) => {
        const [fewer, more] = [Math.min(first, second), Math.max(first, second)]

        expect(RANK[expiryOf(fewer).tone]).toBeGreaterThanOrEqual(RANK[expiryOf(more).tone])
        expect(expiryOf(fewer).text).not.toContain('-')
      })
    )
  })
})
