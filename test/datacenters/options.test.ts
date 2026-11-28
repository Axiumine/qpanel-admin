import { describe, expect, it } from 'vitest'

import { withSaved } from '@/datacenters/options'

const A = { id: 'a', label: 'Alpha' }
const B = { id: 'b', label: 'Beta' }
const PAGE = { options: [A, B], total: 2 }

describe('withSaved', () => {
  it('is the page as it is when nothing is saved', () => {
    expect(withSaved(PAGE, [])).toEqual([A, B])
  })

  it('is the page as it is when every saved entry is on it', () => {
    expect(withSaved(PAGE, [B, A, B])).toEqual([A, B])
  })

  it('puts a saved entry that is not on the page first', () => {
    expect(withSaved(PAGE, [{ id: 'z', label: 'Zeta' }])).toEqual([{ id: 'z', label: 'Zeta' }, A, B])
  })

  it('lists each missing entry once, in the order the nodes name them', () => {
    const Y = { id: 'y', label: 'Yankee' }
    const Z = { id: 'z', label: 'Zeta' }

    expect(withSaved(PAGE, [Z, A, Y, Z])).toEqual([Z, Y, A, B])
  })

  it('matches by id, not by label', () => {
    expect(withSaved(PAGE, [{ id: 'a', label: 'Another name' }])).toEqual([A, B])
    expect(withSaved(PAGE, [{ id: 'c', label: 'Alpha' }])).toEqual([{ id: 'c', label: 'Alpha' }, A, B])
  })
})
