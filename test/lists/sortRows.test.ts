import { describe, expect, it } from 'vitest'

import type { SortOrder } from '@/lists/sorting'
import type { SortValue } from '@/lists/sortRows'
import { sortRows } from '@/lists/sortRows'

const byItself = (row: SortValue) => row
const UP = [{ field: 0, direction: 'ASC' }] as const
const DOWN = [{ field: 0, direction: 'DESC' }] as const

/** A list of single values, sorted by themselves. */
const sorted = (values: readonly SortValue[], sort: SortOrder<number>) => sortRows(values, sort, byItself)

describe('sortRows', () => {
  it('compares numbers as numbers', () => {
    expect(sorted([10, 9, 100, 0], UP)).toEqual([0, 9, 10, 100])
    expect(sorted([10, 9, 100, 0], DOWN)).toEqual([100, 10, 9, 0])
    expect(sorted([-1, -10, 2], UP)).toEqual([-10, -1, 2])
  })

  it('compares the numbers in a text as numbers', () => {
    expect(sorted(['17.2', '9.6', '17.10'], UP)).toEqual(['9.6', '17.2', '17.10'])
    expect(sorted(['db10', 'db2'], UP)).toEqual(['db2', 'db10'])
    expect(sorted(['3 / 9', '10 / 1', '3 / 10'], DOWN)).toEqual(['10 / 1', '3 / 10', '3 / 9'])
  })

  it('compares text without regard to case, and keeps the order of the equal ones', () => {
    expect(sorted(['beta', 'Alpha', 'alpha', 'Gamma'], UP)).toEqual(['Alpha', 'alpha', 'beta', 'Gamma'])
    expect(sorted(['alpha', 'Alpha'], UP)).toEqual(['alpha', 'Alpha'])
    expect(sorted(['Alpha', 'alpha'], DOWN)).toEqual(['Alpha', 'alpha'])
  })

  it('tells a letter with an accent from the one without', () => {
    expect(sorted(['é', 'e'], UP)).toEqual(['e', 'é'])
  })

  it.each([
    ['ascending', UP, ['a', 'b', null, null]],
    ['descending', DOWN, ['b', 'a', null, null]]
  ])('puts the rows with no value last, %s', (_label, sort, expected) => {
    expect(sorted([null, 'b', null, 'a'], sort)).toEqual(expected)
    expect(sorted(['a', null, 'b', null], sort)).toEqual(expected)
  })

  const ROWS = [
    { id: 'a', city: 'Rome', nodes: 2 },
    { id: 'b', city: 'Milan', nodes: 1 },
    { id: 'c', city: 'Rome', nodes: 5 },
    { id: 'd', city: null, nodes: 3 },
    { id: 'e', city: 'Milan', nodes: 1 }
  ]
  const ids = (sort: SortOrder<'city' | 'nodes'>) => sortRows(ROWS, sort, (row, field) => row[field]).map((row) => row.id)

  it('keeps the rows in the order they came in when there is no key', () => {
    expect(ids([])).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('decides by the first key, then by the next where that one finds the rows equal', () => {
    expect(
      ids([
        { field: 'city', direction: 'ASC' },
        { field: 'nodes', direction: 'DESC' }
      ])
    ).toEqual(['b', 'e', 'c', 'a', 'd'])
    expect(
      ids([
        { field: 'nodes', direction: 'ASC' },
        { field: 'city', direction: 'DESC' }
      ])
    ).toEqual(['b', 'e', 'a', 'd', 'c'])
  })

  it('answers a new list and leaves the one it is given as it was', () => {
    const rows = [2, 1]

    const answer = sortRows(rows, [], byItself)
    sortRows(rows, UP, byItself)

    expect(answer).not.toBe(rows)
    expect(rows).toEqual([2, 1])
  })
})
