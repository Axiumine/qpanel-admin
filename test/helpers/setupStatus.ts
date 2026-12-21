import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { refusedBy, stubGraphQL } from './graphql'
import { renderRoute } from './render'

const SIGNED_OUT = { token: null, session: null } as const

/**
 * The test a page that first asks whether an admin exists has to pass when it gets no answer: it shows its form, the one with the
 * field `field`, and stays.
 */
export const describeStatusUnreadable = (path: string, field: string) => {
  describe('when the status cannot be read', () => {
    it.each([
      ['the service is unreachable', { networkError: 'offline' }],
      ['the service fails', refusedBy(500, 'Internal Server Error')]
    ])('shows the form anyway when %s', async (_label, reply) => {
      stubGraphQL({ SetupStatus: reply })
      const { router } = await renderRoute(path, SIGNED_OUT)

      await screen.findByLabelText(field)

      expect(router.state.location.pathname).toBe(path)
    })
  })
}
