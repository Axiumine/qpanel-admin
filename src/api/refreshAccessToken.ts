import type { RefreshMutation } from '@gql/adminAuthorization/graphql'
import type { OperationResult } from '@urql/core'

import { isRateLimited, isRefreshRaceRetry, statusOf } from '@/api/errors'
import type { RefreshBreaker } from '@/api/refreshBreaker'
import { setAccessToken } from '@/api/tokenStore'

/**
 * How many times a `refresh` refused with `REFRESH_RACE_RETRY` is sent again before the refusal is final. Retries, not
 * attempts: the first send is not one, so this is three calls at worst.
 */
export const REFRESH_RACE_RETRIES = 2

/**
 * What a refresh came to.
 *
 * - `refreshed`: a new access token is in the token store.
 * - `deferred`: nothing was learned about the session. The breaker was open, or the call never got an answer (offline,
 *   a dropped connection) or met the service's rate limit. The caller keeps whatever it had.
 * - `refused`: the service looked at the cookie and said no, or a lost race was lost again and again. There is no session.
 */
export type RefreshOutcome = 'refreshed' | 'deferred' | 'refused'

/**
 * Mints a new access token from the refresh cookie, retrying the one failure that is not a failure.
 *
 * Shared by the two callers that refresh: the auth exchange (an access token expired, or a reload wiped it) and the
 * session restore (the first thing a page load asks). `send` is what differs between them: the exchange sends through
 * its own `mutate`, which bypasses its queue, and the restore through a client of its own that has no exchange to
 * recurse into.
 *
 * Two tabs reloading at the same moment both send the same refresh cookie. One wins and rotates it; the other presents a
 * token the service consumed milliseconds ago, and inside the grace window it answers `REFRESH_RACE_RETRY` instead of
 * revoking the family. By then the winner's `Set-Cookie` is in the jar both tabs share, so the retry sends the current
 * token and succeeds, which is why there is no backoff here: the thing being waited for has already happened, and a
 * timer would only delay the admin's first screen. It is bounded because the loop is otherwise unbounded on a service
 * that keeps answering the same code: two retries is a race lost twice in a row (three tabs restoring at once); a third
 * is not a race any more.
 *
 * ⚠️ Two answers say nothing about the session, so neither is a refusal. A bare transport failure never reached the
 * server: `statusOf` answers `undefined` only when the error carries no response at all, never for a real refusal. A 429
 * is the service's rate limit on the refresh itself: it refused to look at the cookie. Either way the breaker opens a
 * cooldown, and a later attempt gets its own chance once the connection is back or the cooldown has elapsed.
 */
export const refreshAccessToken = async (
  send: () => Promise<OperationResult<RefreshMutation>>,
  breaker: RefreshBreaker
): Promise<RefreshOutcome> => {
  /*
   * With no memory of past failures, every operation that hits an expired token would call this again, and each one
   * would dial straight back out: one refresh attempt per operation, no backoff between them. While the breaker is
   * open, skip the network call entirely.
   */
  if (breaker.isOpen()) return 'deferred'

  for (let attempt = 0; attempt <= REFRESH_RACE_RETRIES; attempt++) {
    const result = await send()
    const refresh = result.data?.refresh

    if (refresh !== undefined && refresh.status && refresh.accessToken !== '') {
      breaker.reset()
      setAccessToken(refresh.accessToken)
      return 'refreshed'
    }

    if (result.error !== undefined && (statusOf(result.error) === undefined || isRateLimited(result.error))) {
      breaker.recordFailure()
      return 'deferred'
    }

    // Every other failure is final: a second attempt would present the same cookie to a service that has already
    // refused it.
    if (!isRefreshRaceRetry(result.error)) break
  }

  return 'refused'
}
