import './styles.css'

import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider as UrqlProvider } from 'urql'

import { createGraphQLClient, createRefreshClient } from '@/api/client'
import { leaveSession } from '@/auth/leaveSession'
import { createSessionRestorer } from '@/auth/restoreSession'
import { createAppRouter } from '@/router'

/**
 * The composition root, and the only file that wires the independent pieces together: the urql client, the router, the
 * session restorer (which has a client of its own, see `createRefreshClient`), and React. Everything that decides something lives in a module that is covered and mutated; this file
 * only connects them (and is named, file by file, in `coverage-exempt.txt`, `vitest.config.ts` and
 * `stryker.config.mjs`).
 *
 * `onSessionLost` lives here because it is the one place that legitimately knows about both layers: the API client
 * raises it when a refresh cannot mint a token, and the answer is a trip back to the login page. The client itself
 * stays free of any router import.
 */
const router = createAppRouter({ restoreSession: createSessionRestorer(createRefreshClient()) })

const client = createGraphQLClient({ onSessionLost: leaveSession })

const container = document.getElementById('root')

if (container === null) throw new Error('#root element not found: index.html is not the expected one.')

createRoot(container).render(
  <StrictMode>
    <UrqlProvider value={client}>
      <RouterProvider router={router} />
    </UrqlProvider>
  </StrictMode>
)
