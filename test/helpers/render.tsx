import type { AnyRouter, RouterHistory } from '@tanstack/react-router'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import type { RenderResult } from '@testing-library/react'
import { render, waitFor } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { afterEach, vi } from 'vitest'

import { createGraphQLClient, createRefreshClient } from '@/api/client'
import { setAccessToken } from '@/api/tokenStore'
import { createSessionRestorer } from '@/auth/restoreSession'
import type { AdminIdentity } from '@/auth/session'
import { setSession } from '@/auth/session'
import { createAppRouter } from '@/router'

export const ADMIN: AdminIdentity = { email: 'admin@example.test' }

export interface RenderOptions {
  /**
   * Seeds the in-memory access token. Defaults to a value, because the interesting default is "signed in": with a
   * null token urql's `willAuthError` fires a `Refresh` before every authenticated operation, which every test would
   * then have to stub. Pass `null` to exercise that path on purpose.
   */
  token?: string | null
  /**
   * Seeds the signed-in identity. Pass `null` to hit the router's guard, which then asks the session restorer: a test
   * that does that either stubs the `Refresh` it sends or passes its own restorer as the third argument of `renderRoute`.
   */
  session?: AdminIdentity | null
  /**
   * A history of the test's own, for a test that has to spy on it before the first render (`vi.spyOn(history, 'replace')`).
   * It replaces the memory history `renderRoute` would build from `path`, so it must start at `path`.
   */
  history?: RouterHistory
}

const DEFAULTS = { token: 'tok-1', session: ADMIN } satisfies RenderOptions

/**
 * A client wired to a spy, so a test can assert the session was dropped rather than infer it.
 *
 * Each call builds its own `AbortController` and aborts it once the current test ends, so the client's `online`
 * listener does not outlive the test that registered it on the shared jsdom `window`.
 */
export const clientWithSpy = () => {
  const controller = new AbortController()
  afterEach(() => controller.abort())

  const onSessionLost = vi.fn()
  return { client: createGraphQLClient({ onSessionLost, signal: controller.signal }), onSessionLost }
}

export interface RouterRenderResult extends RenderResult {
  readonly router: AnyRouter
  readonly onSessionLost: ReturnType<typeof vi.fn>
}

/**
 * Renders the real route tree at a real URL.
 *
 * Pages are tested through the router rather than in isolation because the URL *is* their input, and mounting a page
 * component by hand would test it against props no user can produce.
 */
export const renderRoute = async (
  path: string,
  options: RenderOptions = {},
  restoreSession: () => Promise<boolean> = createSessionRestorer(createRefreshClient())
): Promise<RouterRenderResult> => {
  const { token, session, history } = { ...DEFAULTS, ...options }
  if (token !== null) setAccessToken(token)
  if (session !== null) setSession(session)

  const { client, onSessionLost } = clientWithSpy()
  // The app's own factory, given a memory history, not a router assembled here out of the same parts. A local
  // `createRouter({ routeTree: createAppRouteTree() })` would test everything except the one function `main.tsx`
  // calls. The tree is rebuilt per render, not shared: `createAppRouteTree` is a factory precisely so the route
  // definitions are evaluated inside the test rather than at import time (see the note on it in src/router.tsx).
  const router = createAppRouter({ history: history ?? createMemoryHistory({ initialEntries: [path] }), restoreSession })

  const result = render(
    <UrqlProvider value={client}>
      <RouterProvider router={router as never} />
    </UrqlProvider>
  )

  await waitFor(() => {
    expect(router.state.status).toBe('idle')
  })

  return { ...result, router, onSessionLost }
}
