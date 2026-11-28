import { describe, expect, it } from 'vitest'

import { aLabelTitle } from '@/domains/names'

describe('aLabelTitle', () => {
  it('is the A-label form when it differs from what is shown', () => {
    expect(aLabelTitle('müller.de', 'xn--mller-kva.de')).toBe('xn--mller-kva.de')
  })

  it('is nothing for a name that is the same in both forms', () => {
    expect(aLabelTitle('example.com', 'example.com')).toBeUndefined()
  })
})
