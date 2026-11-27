import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import type { RenderResult } from '@testing-library/react'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

/**
 * Renders one element inside a router of its own, at `/`.
 *
 * For a component that needs a router context (it renders a `Link`) but is handed everything it shows as props, so
 * that the test can put it in a state the real route tree never reaches: the sidebar on a path that lights none of its
 * sections, say. Anything that depends on the app's own routes goes through `renderRoute` instead.
 */
export const renderInRouter = async (element: ReactElement): Promise<RenderResult> => {
  const rootRoute = createRootRoute({ component: () => element })
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] })
  })

  const result = render(<RouterProvider router={router as never} />)
  await router.load()

  return result
}
