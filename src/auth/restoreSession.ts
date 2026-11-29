import type { Client } from '@urql/core'

import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { refreshAccessToken, type RefreshOptions } from '@/api/refreshAccessToken'
import { createRefreshBreaker } from '@/api/refreshBreaker'
import { getSession, setSession } from '@/auth/session'

/**
 * Whether this page load has a session, asked once.
 *
 * A reload wipes the in-memory access token and the identity with it; what survives is the httpOnly refresh cookie,
 * which only the service can read. So the first thing a guarded page needs is one `refresh`: it answers "yes, here is
 * an access token" or "no", and the router's guard waits for it before it decides between the page and the login form.
 *
 * - **Once per page load.** The answer is kept, failures included. A refusal means there is no cookie worth presenting,
 *   and asking again from the next guard evaluation would spend the refresh rate limit and re-rotate a cookie for
 *   nothing. Signing in sets the session itself, and the `getSession()` check comes first, so a sign-in after a failed
 *   restore is not shadowed by it.
 * - **Any answer but a new token is "no session".** A refusal, the service's rate limit, an unreachable or failing service: the
 *   caller sends the admin to the login form, where the next request finds out which of them it was. Nothing was lost,
 *   because there was no session in this page load to lose.
 * - **The identity is not known after a restore.** `refresh` answers an access token and nothing else, so the session is
 *   `{ email: null }` until a sign-in in this page load says otherwise, or `useIdentity` has asked `me` once the page is up.
 *
 * `client` is `createRefreshClient()`'s: see the note there on why this does not go through the app's own.
 */
export const createSessionRestorer = (client: Client, options: RefreshOptions = {}): (() => Promise<boolean>) => {
  let pending: Promise<boolean> | undefined

  const restore = async (): Promise<boolean> => {
    const outcome = await refreshAccessToken(
      () => client.mutation(RefreshDocument, {}).toPromise(),
      createRefreshBreaker(),
      options
    )
    if (outcome !== 'refreshed') return false

    setSession({ email: null })
    return true
  }

  return () => {
    if (getSession() !== null) return Promise.resolve(true)

    pending ??= restore()
    return pending
  }
}
