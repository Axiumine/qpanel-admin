import { describe, expect, it } from 'vitest'

import { environmentOf } from '@/domains/environment'
import { environmentText, nodesText, SHARED_LABEL } from '@/instances/labels'

describe('environmentText', () => {
  it('names each environment', () => {
    expect(environmentText('DEVELOPMENT')).toBe('Development')
    expect(environmentText('PRODUCTION')).toBe('Production')
  })

  it.each([null, undefined])('says an instance with %s serves every environment', (environment) => {
    expect(SHARED_LABEL).toBe('Shared by every environment')
    expect(environmentText(environment)).toBe(SHARED_LABEL)
  })
})

describe('nodesText', () => {
  it.each([
    [0, '0 nodes'],
    [1, '1 node'],
    [2, '2 nodes'],
    [50, '50 nodes']
  ])('says %i as %j', (count, text) => {
    expect(nodesText(count)).toBe(text)
  })
})

describe('environmentOf', () => {
  it.each(['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'] as const)('reads %s as itself', (environment) => {
    expect(environmentOf(environment)).toBe(environment)
  })

  it.each(['', 'production', 'QA'])('reads %j as "all"', (value) => {
    expect(environmentOf(value)).toBe('')
  })
})
