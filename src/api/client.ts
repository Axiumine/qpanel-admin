import { cacheExchange, Client, fetchExchange, mapExchange, type Operation } from '@urql/core'
import { authExchange } from '@urql/exchange-auth'

import { CTX_ADMIN_AUTHORIZATION, ENDPOINT, requiresAuth } from '@/api/endpoints'
import { isAuthExpired, isSessionGone } from '@/api/errors'
import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { refreshAccessToken, type RefreshOptions } from '@/api/refreshAccessToken'
import { createRefreshBreaker } from '@/api/refreshBreaker'
import { clearAccessToken, getAccessToken } from '@/api/tokenStore'

export interface CreateGraphQLClientOptions {
  /**
   * Called when the refresh mutation cannot mint a new access token, or when an authenticated endpoint says the
   * session is over. The caller drops the admin back to the login page. Kept as a callback rather than a router
   * import so the API layer stays independent of TanStack Router, and so a test can observe it directly.
   */
  onSessionLost: () => void

  /** The refresh breaker's clock. Defaults to `Date.now`; a test passes its own instead. */
  now?: () => number

  /** The pause between two sends of a lost refresh race. Defaults to a timer; a test passes its own instead. */
  wait?: RefreshOptions['wait']

  /** The link to the browser's other tabs (`createTabLink`). Without one the client refreshes on its own. */
  tabs?: RefreshOptions['tabs']

  /**
   * Tears down the client's `online` listener when aborted. Production callers pass nothing: the client lives as
   * long as the page, and the listener should too. A test that builds a client per test passes a per-test
   * controller's signal and aborts it in teardown, or the shared jsdom `window` accumulates one listener per client
   * the suite ever constructs.
   */
  signal?: AbortSignal
}

/**
 * The single urql client.
 *
 * `cacheExchange` is the document cache, not Graphcache: results are keyed by query + variables, and a mutation
 * invalidates every cached query that returned one of the `__typename`s the mutation touched. That falls down in
 * exactly one case, a mutation that creates or deletes, where the response mentions no typename of the list it
 * changed: such a mutation has to name the affected types explicitly through `additionalTypenames` at the call site.
 *
 * ⚠️ **Nothing secret may enter that cache.** `revealSecret` (Phase 8) is a mutation precisely so that it is never
 * cached, and its caller must run it with `requestPolicy: 'network-only'` and keep the plaintext in component state
 * only (parent `docs/security.md`). A query that returned a secret would put it in a map that lives as long as the page.
 *
 * `fetchOptions.credentials: 'include'` is what carries the refresh cookie. It works because the app and the
 * services share one origin; see the comment in vite.config.ts.
 */
export const createGraphQLClient = ({
  onSessionLost,
  now = Date.now,
  wait,
  tabs,
  signal
}: CreateGraphQLClientOptions): Client => {
  /** The token each request left with: a refusal is about that one, which may no longer be the one in the store. */
  const sentWith = new WeakMap<Operation, string>()
  /** The token of the request that made the exchange refresh, or `null` when it had none to send. */
  let refused: string | null = null

  /*
   * One breaker per `Client`, not a module-level one: `authExchange`'s initializer runs once per client, so this
   * closure already gives every browser tab, and every urql client this repo ever constructs, its own cooldown:
   * never one client's outage silencing another's retries.
   */
  const refreshBreaker = createRefreshBreaker(now)

  // No `typeof window` guard: this bundle is a Vite SPA with no SSR entry point, so `window` always exists by the
  // time a `Client` is constructed, and the guard would be an untestable branch.
  //
  // The `signal.aborted` guard is explicit rather than left to `addEventListener` itself: per spec an
  // already-aborted signal registers nothing on its own, but nothing here depends on that. Omitting the option
  // entirely when there is no `signal` is what `exactOptionalPropertyTypes` demands: `AddEventListenerOptions['signal']`
  // has no `undefined` in its type, so `{ signal }` does not typecheck when `signal` is absent.
  if (signal?.aborted !== true) {
    window.addEventListener('online', () => refreshBreaker.reset(), signal === undefined ? undefined : { signal })
  }

  return new Client({
    url: ENDPOINT.adminResource,
    fetchOptions: { credentials: 'include' },
    /**
     * POST for queries too, against urql's default of `'within-url-limit'`.
     *
     * Every service constructs its `ApolloServer` with `csrfPrevention: true`, which rejects a GET that carries none
     * of the preflight-forcing headers (`apollo-require-preflight`, `x-apollo-operation-name`), and urql sends none
     * of them. Left at the default, every query short enough to fit in a URL comes back as "This operation has been
     * blocked as a potential Cross-Site Request Forgery" while mutations work, which reads as a schema problem.
     *
     * It is also the right call independently of Apollo: `credentials: 'include'` plus a GET is the exact shape CSRF
     * prevention exists to stop, and a query string ends up in nginx access logs and browser history.
     */
    preferGetMethod: false,
    exchanges: [
      cacheExchange,
      authExchange(async (utils) => ({
        addAuthToOperation(operation) {
          const token = getAccessToken()
          // The token goes only where it is checked. The public endpoint is reached by an admin who is signing in, and
          // has no use for a bearer: a token that was never asked for is a token sent for nothing.
          if (token === null || !requiresAuth(operation.context.url)) return operation

          // `Bearer access:<token>`: the `access:` prefix is part of what the service validates the header against,
          // not decoration. Without it the service answers 498.
          const sent = utils.appendHeaders(operation, { Authorization: `Bearer access:${token}` })
          sentWith.set(sent, token)
          return sent
        },

        /**
         * Refresh *before* sending, when there is no token to send and the endpoint needs one. This is the whole
         * page-reload story: the access token lives in memory, a reload wipes it, and the first authenticated
         * operation after the reload silently re-mints it from the httpOnly cookie instead of bouncing the admin to
         * the login page.
         */
        willAuthError(operation) {
          return getAccessToken() === null && requiresAuth(operation.context.url)
        },

        /** 498 (or the resource service's `UNAUTHENTICATED`) is "access token expired or deleted". Nothing else is retryable. */
        didAuthError(error, operation) {
          if (!isAuthExpired(error)) return false

          // Read by `refreshAuth`, which the exchange calls at once.
          refused = sentWith.get(operation) ?? null
          return true
        },

        /**
         * Mint a new access token from the refresh cookie (`refreshAccessToken`: the race retry, the breaker, the answers
         * that say nothing about the session). Only a refusal ends the session; a deferred refresh keeps it and lets the
         * operation that triggered it surface its own failure.
         */
        async refreshAuth() {
          const outcome = await refreshAccessToken(
            () => utils.mutate(RefreshDocument, {}, CTX_ADMIN_AUTHORIZATION),
            refreshBreaker,
            { wait, tabs, refused }
          )
          if (outcome !== 'refused') return

          clearAccessToken()
          onSessionLost()
        }
      })),

      /**
       * The other way a session ends.
       *
       * `authExchange` only knows about 498, because 498 is the only status a refresh can fix. The ones in
       * `isSessionGone` (401 no session, 412 account gone, 499 token required, and the resource service's
       * `FORBIDDEN`) are terminal, and they arrive on ordinary domain operations rather than on the refresh. Without
       * this the admin would sit on a screen showing an error, still nominally signed in, with every subsequent
       * action failing the same way.
       *
       * ⚠️ **Only for an endpoint that needs a session.** The public endpoint answers 401 to a wrong password and
       * 403 to a wrong setup token, and neither says anything about a session there is none of: ending one would
       * reload the login page under the form that is showing the error.
       *
       * Placed below `authExchange` in the chain, so results reach it on the way back up before the retry logic sees
       * them. A 498 passes straight through: it is not in `isSessionGone`, and whether to retry it is
       * `authExchange`'s decision, not this one's.
       */
      mapExchange({
        onError(error, operation) {
          if (!requiresAuth(operation.context.url) || !isSessionGone(error)) return

          clearAccessToken()
          onSessionLost()
        }
      }),
      fetchExchange
    ]
  })
}

/**
 * The client of the one request that has no session to lean on: the refresh a page load makes before anything else
 * (`src/auth/restoreSession.ts`).
 *
 * ⚠️ **Not the app's client, on purpose.** Sent through `createGraphQLClient`'s, a refresh with no token is the very
 * thing `willAuthError` answers with a refresh of its own (two round trips for one), a refusal ends the session through
 * `onSessionLost` (a full page load, on a visit that never had a session to lose, which would throw away the
 * `?redirect=` the guard is about to write), and the result goes through a document cache. This one has `fetchExchange`
 * and nothing else: no cache, no retry, no verdict on the session. The caller reads the outcome and decides.
 *
 * Same transport as the app's client, for the same reasons: the refresh cookie travels (`credentials: 'include'`, one
 * origin) and the request is a POST (Apollo's `csrfPrevention` refuses a GET without a preflight-forcing header).
 */
export const createRefreshClient = (): Client =>
  new Client({
    url: ENDPOINT.adminAuthorization,
    fetchOptions: { credentials: 'include' },
    preferGetMethod: false,
    exchanges: [fetchExchange]
  })
