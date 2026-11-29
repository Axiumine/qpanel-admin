import type { RefreshMutation } from '@gql/adminAuthorization/graphql'
import type { CombinedError, OperationResult } from '@urql/core'

import { isRateLimited, isRefreshRaceRetry, isServerFault, statusOf } from '@/api/errors'
import type { RefreshBreaker } from '@/api/refreshBreaker'
import { createTabLink, type TabLink } from '@/api/tabLink'
import { getAccessToken, getTokenEpoch, setAccessToken } from '@/api/tokenStore'
import { delay } from '@/lib/delay'

/**
 * How long to wait before each new send of a `refresh` refused with `REFRESH_RACE_RETRY`, in milliseconds. Its length is
 * the number of retries: the first send is not one, so this is four calls at worst.
 *
 * ⚠️ **The sum stays well under the service's ten second grace window.** Past it, a retry that still presented the consumed
 * token would be read as a replay, which ends the whole login.
 */
export const REFRESH_RACE_BACKOFF_MS: readonly number[] = [250, 1_000, 3_000]

/**
 * What a refresh came to.
 *
 * - `refreshed`: a new access token is in the token store, minted by this call or by a sibling tab.
 * - `deferred`: nothing was learned about the session. The breaker was open, or the call never got an answer (offline,
 *   a dropped connection), met the service's rate limit or a server fault, or lost the rotation race every time. Or the
 *   session ended in this tab while the call was under way, and its answer was dropped. The caller keeps what it has.
 * - `refused`: the service looked at the cookie and said no. There is no session.
 */
export type RefreshOutcome = 'refreshed' | 'deferred' | 'refused'

export interface RefreshOptions {
  /** How the pause between two sends of a lost race is taken. Defaults to a timer; a test passes its own. */
  wait?: ((milliseconds: number) => Promise<void>) | undefined

  /** The link to the browser's other tabs. Defaults to a link to none: the refresh waits for nobody and tells nobody. */
  tabs?: TabLink | undefined

  /**
   * The access token the caller is done with: the one a request was refused with, or `null` when it had none. Another
   * one in the store is newer, and is taken instead of rotating again. Defaults to the one held when the call is made.
   */
  refused?: string | null | undefined
}

/**
 * A failure that leaves the session undecided: the call never reached the server (no status at all), the service's rate
 * limit, or a fault on the server's side. Only a refusal of the cookie (401, 412, 499, 498) is a verdict.
 */
const saysNothing = (error: CombinedError): boolean =>
  statusOf(error) === undefined || isRateLimited(error) || isServerFault(error)

/** Opens the breaker's cooldown and keeps the session. */
const defer = (breaker: RefreshBreaker): RefreshOutcome => {
  breaker.recordFailure()
  return 'deferred'
}

/**
 * Mints a new access token from the refresh cookie, retrying the one failure that is not a failure.
 *
 * Shared by the two callers that refresh: the auth exchange (an access token expired, or a reload wiped it) and the
 * session restore (the first thing a page load asks). `send` is what differs between them: the exchange sends through
 * its own `mutate`, which bypasses its queue, and the restore through a client of its own that has no exchange to
 * recurse into.
 *
 * ⚠️ **One tab at a time** (`tabs.exclusively`): every tab presents the same cookie, and each rotation deletes the access
 * token of the one before. A tab that waited its turn takes the token a sibling sent meanwhile instead of rotating again.
 *
 * Two requests can still present the same refresh cookie (a browser without Web Locks, a rotation whose answer was lost).
 * One wins and rotates it; the other, inside the service's grace window, is answered `REFRESH_RACE_RETRY` instead of
 * having the family revoked. ⚠️ **That answer can arrive before the winner's own**: the service refuses the loser as soon
 * as the winner has claimed the token, while the winner is still reading the database and writing the new session. So a
 * retry sent at once presents the same cookie again; each retry waits longer than the one before it
 * (`REFRESH_RACE_BACKOFF_MS`), long enough for the winner's `Set-Cookie` to reach the jar they share. It is bounded, and
 * a race lost every time is no verdict either: the session is kept.
 *
 * ⚠️ Four answers say nothing about the session, so none is a refusal. A bare transport failure never reached the
 * server: `statusOf` answers `undefined` only when the error carries no response at all, never for a real refusal. A 429
 * is the service's rate limit on the refresh itself: it refused to look at the cookie. A 500, 502, 503 or 504 is a
 * service or a gateway that is not working: the cookie was never judged. And a race lost to the end. Each way the breaker
 * opens a cooldown, and a later attempt gets its own chance once the cooldown has elapsed.
 */
export const refreshAccessToken = async (
  send: () => Promise<OperationResult<RefreshMutation>>,
  breaker: RefreshBreaker,
  { wait = delay, tabs = createTabLink(), refused = getAccessToken() }: RefreshOptions = {}
): Promise<RefreshOutcome> => {
  const epoch = getTokenEpoch()
  const sharedSince = tabs.watch()
  /** A sign-out, or a session that ended, since this call was made: nothing it learns may bring a token back. */
  const sessionEnded = (): boolean => getTokenEpoch() !== epoch

  /** The outcome that needs no request, when there is one. */
  const settled = (): RefreshOutcome | undefined => {
    if (sessionEnded()) return 'deferred'

    const shared = sharedSince()
    if (shared !== null) setAccessToken(shared)

    const held = getAccessToken()
    if (held === null || held === refused) return undefined

    breaker.reset()
    return 'refreshed'
  }

  // A signed-in tab has a sibling's token in its store as soon as it arrives: nothing to queue for.
  const already = settled()
  if (already !== undefined) return already

  /*
   * With no memory of past failures, every operation that hits an expired token would call this again, and each one
   * would dial straight back out: one refresh attempt per operation, no backoff between them. While the breaker is
   * open, skip the network call entirely.
   */
  if (breaker.isOpen()) return 'deferred'

  return tabs.exclusively(async () => {
    for (let attempt = 0; ; attempt++) {
      // After the wait for the lock, and after each pause: a sibling may have done the work, or the session may be over.
      const meanwhile = settled()
      if (meanwhile !== undefined) return meanwhile

      const result = await send()
      if (sessionEnded()) return 'deferred'

      const refresh = result.data?.refresh

      if (refresh !== undefined && refresh.status && refresh.accessToken !== '') {
        breaker.reset()
        setAccessToken(refresh.accessToken)
        tabs.share(refresh.accessToken)
        return 'refreshed'
      }

      // The code first: a proxy that rewrote the status beside it must not turn a lost race into anything else.
      if (!isRefreshRaceRetry(result.error)) {
        // A refusal is final: a second attempt would present the same cookie to a service that has already refused it.
        return result.error !== undefined && saysNothing(result.error) ? defer(breaker) : 'refused'
      }

      const pause = REFRESH_RACE_BACKOFF_MS[attempt]
      if (pause === undefined) return defer(breaker)

      await wait(pause)
    }
  })
}
