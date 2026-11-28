import { describe, expect, it } from 'vitest'

import { ENVIRONMENT_LABEL, ENVIRONMENTS } from '@/domains/environment'

describe('the environments', () => {
  it('are the four of the service, in the order a picker lists them, each with its words', () => {
    expect(ENVIRONMENTS.map((environment) => [environment, ENVIRONMENT_LABEL[environment]])).toEqual([
      ['DEVELOPMENT', 'Development'],
      ['TESTING', 'Testing'],
      ['STAGING', 'Staging'],
      ['PRODUCTION', 'Production']
    ])
  })
})
