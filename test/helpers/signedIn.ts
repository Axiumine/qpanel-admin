import { screen } from '@testing-library/react'
import { expect } from 'vitest'

import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'

import type { RouterRenderResult } from './render'

/** What a sign-in that worked leaves behind: the token `tok-1` in the store, the admin on the dashboard, in the shell. */
export const expectSignedIn = ({ router, onSessionLost }: Pick<RouterRenderResult, 'router' | 'onSessionLost'>) => {
  expect(getAccessToken()).toBe('tok-1')
  expect(getSession()).toEqual({ email: 'admin@example.test' })
  expect(router.state.location.pathname).toBe('/')
  expect(onSessionLost).not.toHaveBeenCalled()
  expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
}
