import { describe, expect, it } from 'vitest'

import { moreThanListed, withAll, withCurrent } from '@/domains/options'

const A = { id: 'a', label: 'Alpha' }
const B = { id: 'b', label: 'Beta' }
const PAGE = { options: [A, B], total: 2 }

describe('withCurrent', () => {
  it('is the page as it is when there is no current entry', () => {
    expect(withCurrent(PAGE, undefined)).toEqual([A, B])
  })

  it('is the page as it is when the current entry is on it', () => {
    expect(withCurrent(PAGE, { id: 'b', label: 'Beta' })).toEqual([A, B])
  })

  it('puts a current entry that is not on the page first', () => {
    expect(withCurrent(PAGE, { id: 'z', label: 'Zeta (archived)' })).toEqual([{ id: 'z', label: 'Zeta (archived)' }, A, B])
  })

  it('matches the current entry by its id, not by its label', () => {
    expect(withCurrent(PAGE, { id: 'a', label: 'Another name' })).toEqual([A, B])
    expect(withCurrent(PAGE, { id: 'c', label: 'Alpha' })).toEqual([{ id: 'c', label: 'Alpha' }, A, B])
  })
})

describe('moreThanListed', () => {
  it('says nothing when the page is all there is', () => {
    expect(moreThanListed(PAGE)).toBeUndefined()
    expect(moreThanListed({ options: [], total: 0 })).toBeUndefined()
  })

  it('says how many are listed of how many there are when the page is not all of them', () => {
    expect(moreThanListed({ options: [A, B], total: 3 })).toBe('Only the first 2 of 3 are listed.')
  })
})

describe('withAll', () => {
  const all = { id: '', label: 'All' }
  const page = { options: [{ id: 'a', label: 'Alpha' }], total: 7 }

  it('puts "All" first, and counts it, while nothing is typed', () => {
    expect(withAll({ page, failed: false }, '', all)).toStrictEqual({
      page: { options: [all, { id: 'a', label: 'Alpha' }], total: 8 },
      failed: false
    })
  })

  it('leaves what a search answers as it is', () => {
    expect(withAll({ page, failed: false }, 'al', all)).toStrictEqual({ page, failed: false })
  })

  it('keeps no page, and a failure, as they are', () => {
    expect(withAll({ page: undefined, failed: true }, '', all)).toStrictEqual({ page: undefined, failed: true })
  })
})
