import { describe, expect, it } from 'vitest'

import type { SortOrder } from '@/lists/sorting'
import { nextSort } from '@/lists/sorting'

type Field = 'NAME' | 'CITY' | 'DAY'

const NAME_UP = { field: 'NAME', direction: 'ASC' } as const
const NAME_DOWN = { field: 'NAME', direction: 'DESC' } as const
const CITY_UP = { field: 'CITY', direction: 'ASC' } as const
const CITY_DOWN = { field: 'CITY', direction: 'DESC' } as const
const DAY_UP = { field: 'DAY', direction: 'ASC' } as const

const click = (sort: SortOrder<Field>, field: Field) => nextSort(sort, field, false)
const shiftClick = (sort: SortOrder<Field>, field: Field) => nextSort(sort, field, true)

describe('nextSort, on a click', () => {
  it('sorts by the column ascending when nothing is sorted', () => {
    expect(click([], 'NAME')).toEqual([NAME_UP])
  })

  it('goes from ascending to descending to the default order', () => {
    expect(click([NAME_UP], 'NAME')).toEqual([NAME_DOWN])
    expect(click([NAME_DOWN], 'NAME')).toEqual([])
  })

  it('drops the other column, and starts this one ascending whichever way that one went', () => {
    expect(click([CITY_UP], 'NAME')).toEqual([NAME_UP])
    expect(click([CITY_DOWN], 'NAME')).toEqual([NAME_UP])
  })

  it.each([
    ['first, ascending', [NAME_UP, CITY_UP]],
    ['first, descending', [NAME_DOWN, CITY_UP]],
    ['second, ascending', [CITY_UP, NAME_UP]],
    ['second, descending', [CITY_UP, NAME_DOWN]]
  ])('makes a column of a sort of several the only one, ascending: %s', (_label, sort) => {
    expect(click(sort, 'NAME')).toEqual([NAME_UP])
  })

  it('drops a sort of several for a column that is not in it', () => {
    expect(click([NAME_UP, CITY_DOWN], 'DAY')).toEqual([DAY_UP])
  })
})

describe('nextSort, on a Shift+click', () => {
  it('sorts by the column ascending when nothing is sorted', () => {
    expect(shiftClick([], 'NAME')).toEqual([NAME_UP])
  })

  it('adds the column at the end, ascending, and keeps the others as they are', () => {
    expect(shiftClick([CITY_DOWN], 'NAME')).toEqual([CITY_DOWN, NAME_UP])
    expect(shiftClick([CITY_DOWN, DAY_UP], 'NAME')).toEqual([CITY_DOWN, DAY_UP, NAME_UP])
  })

  it('turns an ascending column descending where it is', () => {
    expect(shiftClick([CITY_DOWN, NAME_UP, DAY_UP], 'NAME')).toEqual([CITY_DOWN, NAME_DOWN, DAY_UP])
    expect(shiftClick([NAME_UP, CITY_UP], 'NAME')).toEqual([NAME_DOWN, CITY_UP])
  })

  it('takes a descending column out', () => {
    expect(shiftClick([CITY_DOWN, NAME_DOWN, DAY_UP], 'NAME')).toEqual([CITY_DOWN, DAY_UP])
  })

  it('goes back to the default order when the last column is taken out', () => {
    expect(shiftClick([NAME_DOWN], 'NAME')).toEqual([])
  })

  it('leaves the sort it is given as it was', () => {
    const sort = [CITY_UP, NAME_UP]

    shiftClick(sort, 'NAME')
    shiftClick(sort, 'DAY')

    expect(sort).toEqual([CITY_UP, NAME_UP])
  })
})
