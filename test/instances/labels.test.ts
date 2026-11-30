import { describe, expect, it } from 'vitest'

import { environmentOf } from '@/domains/environment'
import { environmentsText, nodesText } from '@/instances/labels'

describe('environmentsText', () => {
  it('names the one environment of an instance', () => {
    expect(environmentsText(['DEVELOPMENT'])).toBe('Development')
    expect(environmentsText(['PRODUCTION'])).toBe('Production')
  })

  it('names every environment, in the order given, with a comma between them', () => {
    expect(environmentsText(['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'])).toBe(
      'Development, Testing, Staging, Production'
    )
    expect(environmentsText(['STAGING', 'PRODUCTION'])).toBe('Staging, Production')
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
