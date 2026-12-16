import './styles.css'

import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider as UrqlProvider } from 'urql'

import { createGraphQLClient, createRefreshClient } from '@/api/client'
import { browserTabApis, createTabLink } from '@/api/tabLink'
import { leaveSession, setSignOutAnnouncer } from '@/auth/leaveSession'
import { createSessionRestorer } from '@/auth/restoreSession'
import { env } from '@/env'
import { startReporting } from '@/reporting/startReporting'
import { createAppRouter } from '@/router'

/**
 * The composition root, and the only file that wires the independent pieces together: the urql client, the router, the
 * session restorer (which has a client of its own, see `createRefreshClient`), the link to the other tabs, and React. Everything that decides something lives in a module that is covered and mutated; this file
 * only connects them (and is named, file by file, in `coverage-exempt.txt`, `vitest.config.ts` and
 * `stryker.config.mjs`).
 *
 * `onSessionLost` lives here because it is the one place that legitimately knows about both layers: the API client
 * raises it when a refresh cannot mint a token, and the answer is a trip back to the login page. The client itself
 * stays free of any router import.
 *
 * Error reporting starts first, so that what fails while the app is put together is heard too (nothing starts without a DSN).
 */
const rootOptions = startReporting(env)

// One link for the page: the restore and the client refresh one tab at a time, and share what they mint.
// A sign-out in one tab ends the session of all of them: a tab that is told leaves at once, and does not tell the others again.
const tabs = createTabLink(browserTabApis(window), { onSignOut: () => leaveSession({ announce: false }) })

setSignOutAnnouncer(tabs.announceSignOut)

const router = createAppRouter({ restoreSession: createSessionRestorer(createRefreshClient(), { tabs }) })

const client = createGraphQLClient({ onSessionLost: leaveSession, tabs })

const container = document.getElementById('root')

if (container === null) throw new Error('#root element not found: index.html is not the expected one.')

createRoot(container, rootOptions).render(
  <StrictMode>
    <UrqlProvider value={client}>
      <RouterProvider router={router} />
    </UrqlProvider>
  </StrictMode>
)
