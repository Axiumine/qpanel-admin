import { describe, expect, it } from 'vitest'

import { expiryOf, expiryShare, SOON_DAYS } from '@/domains/expiry'

describe('expiryOf', () => {
  it.each([
    [-400, 'Expired 400 days ago', 'expired'],
    [-2, 'Expired 2 days ago', 'expired'],
    [-1, 'Expired 1 day ago', 'expired'],
    [0, 'Expires today', 'soon'],
    [1, '1 day', 'soon'],
    [2, '2 days', 'soon'],
    [29, '29 days', 'soon'],
    [30, '30 days', 'soon'],
    [31, '31 days', 'ok'],
    [365, '365 days', 'ok']
  ])('says %i days as "%s", with the tone %s', (daysToExpiry, text, tone) => {
    expect(expiryOf(daysToExpiry)).toEqual({ text, tone })
  })

  it('flags thirty days or fewer as soon', () => {
    expect(SOON_DAYS).toBe(30)
  })
})

describe('expiryShare', () => {
  it.each([
    [-10, 0],
    [0, 0],
    [1, 0],
    [73, 20],
    [364, 100],
    [365, 100],
    [800, 100]
  ])('gives %i days the share %i', (daysToExpiry, share) => {
    expect(expiryShare(daysToExpiry)).toBe(share)
  })
})
