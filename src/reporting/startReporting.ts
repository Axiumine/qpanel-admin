import { captureException, globalHandlersIntegration, init, linkedErrorsIntegration } from '@sentry/react'
import type { RootOptions } from 'react-dom/client'

import type { AppEnv } from '@/env'
import { withholdText } from '@/reporting/withholdText'

/** Where the browser sends its reports: this origin, which nginx forwards to Sentry (ADR-028). The CSP names no other host. */
export const TUNNEL_PATH = '/sentry-tunnel'

/**
 * Starts error reporting when a DSN is configured, and answers the options React's root takes with it. With no DSN nothing is
 * started and the options are empty: nothing changes.
 *
 * No default integration is on: they read the page's address, the DOM, the console, requests and storage. Two are added by name:
 * the one that hears uncaught errors and unhandled rejections, and the one that follows an error's causes. An error a React error
 * boundary catches (the router's) reaches neither, so the root hands it over. Every event is rebuilt by `withholdText`, and the
 * request that carries it takes neither a cookie nor the page's address with it.
 */
export const startReporting = ({
  sentryDsn,
  sentryEnvironment
}: Pick<AppEnv, 'sentryDsn' | 'sentryEnvironment'>): RootOptions => {
  if (sentryDsn === '') return {}

  init({
    dsn: sentryDsn,
    environment: sentryEnvironment,
    tunnel: TUNNEL_PATH,
    transportOptions: { fetchOptions: { credentials: 'omit', referrerPolicy: 'no-referrer' } },
    defaultIntegrations: false,
    integrations: [globalHandlersIntegration(), linkedErrorsIntegration()],
    // Tells Sentry not to record the address a report comes from. nginx does not forward it either.
    dataCollection: { userInfo: false },
    // A message is not an error, so it gets no stack trace of its own, and with no error in it `withholdText` drops it.
    attachStacktrace: false,
    // Counts of the reports the SDK dropped, sent on their own when the page is hidden: not an error, so not sent.
    sendClientReports: false,
    beforeSend: withholdText
  })

  return {
    // A handler given to the root replaces React's own, which prints the error. It is still printed: the console is where a
    // developer reads the message that no report carries.
    onCaughtError: (error) => {
      console.error(error)
      captureException(error)
    }
  }
}
