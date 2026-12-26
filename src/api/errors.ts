import type { CombinedError } from '@urql/core'

/**
 * How the four services report an error, and what the SPA does with each.
 *
 * Two dialects share one browser, and this file reads both:
 *
 * - **public, refresh and logout services** raise koa-utils' `throwGraphQLError(status, title, desc)`, which builds
 *   `new GraphQLError(title, { extensions: { http: { status }, description: desc } })`. Apollo Server turns
 *   `extensions.http` into the response's real HTTP status, which is why the status is read off `error.response`
 *   first: it is there whether or not Apollo also echoes the `http` extension back in the body. The extension is the
 *   fallback, for the case where a proxy rewrote the status but the body survived intact.
 * - **the resource service** raises `{ message, extensions: { code } }` and nothing else: a code the client branches
 *   on, and the one fixed message the code owns. Outside GraphQL execution (authentication, the router) the code
 *   comes with a real status; inside a resolver it rides in the `errors` array of a 200 response, so the code is the
 *   only thing to read there.
 */
export const HTTP = {
  badRequest: 400,
  unauthorized: 401,
  forbidden: 403,
  preconditionFailed: 412,
  conflict: 409,
  tooManyRequests: 429,
  /** Access token expired or deleted from Redis. The one status that means "refresh and retry". */
  invalidToken: 498,
  tokenRequired: 499,
  internal: 500
} as const

/**
 * ⚠️ **The resource service's codes are a contract with this client** (its README, "Errors"): a rename on either
 * side silently breaks a branch here. `REFRESH_RACE_RETRY` is the refresh service's one code, from qpanel-common's
 * `REFRESH_RACE_RETRY_CODE`. They are duplicated rather than imported because the backend package is a Node-only
 * library this bundle does not depend on, and nothing checks that the two agree.
 */
export const ERROR_CODE = {
  unauthenticated: 'UNAUTHENTICATED',
  forbidden: 'FORBIDDEN',
  rateLimited: 'RATE_LIMITED',
  refreshRaceRetry: 'REFRESH_RACE_RETRY',
  /**
   * The account operations' own (`changePassword`, `requestEmailChange`). They arrive in the `errors` of a 200 and none of them ends
   * the session: the forms branch on them and say a sentence of their own (`src/auth/accountMessages.ts`).
   */
  invalidPassword: 'INVALID_PASSWORD',
  /** `revealSecret` when the password was not typed in the last ten minutes: the SPA asks for it (`PasswordConfirm`) and asks again. */
  passwordRequired: 'PASSWORD_REQUIRED',
  weakPassword: 'WEAK_PASSWORD',
  mailUnavailable: 'MAIL_UNAVAILABLE',
  mailFailed: 'MAIL_FAILED',
  badUserInput: 'BAD_USER_INPUT',
  /**
   * The registrar and client operations' own, with `BAD_USER_INPUT` above. `NOT_FOUND` is a row that is gone (deleted from another tab);
   * `CONFLICT` is a name already taken, or a row a domain still names (a registrar to delete, a client to delete). They arrive in the
   * `errors` of a 200, end no session, and each page has a sentence of its own for them (`src/registrars/messages.ts`,
   * `src/clients/messages.ts`).
   */
  notFound: 'NOT_FOUND',
  conflict: 'CONFLICT'
} as const

/**
 * Statuses that mean the session is gone for good: no refresh can recover them.
 *
 * Typed to admit `undefined` so `isSessionGone` can hand it a status that was never found without a guard of its
 * own. A `status !== undefined &&` in front of the lookup reads as a safety check but is not one: `undefined` is not
 * in the list, so the answer is `false` either way.
 *
 * 401 no usable cookie, 412 the account is gone, 499 token required. 403 is *not* here, on purpose: it is the status
 * of a wrong setup token on the public endpoint. The resource service's own 403 is the `FORBIDDEN` code below.
 */
const SESSION_GONE: readonly (number | undefined)[] = [HTTP.unauthorized, HTTP.preconditionFailed, HTTP.tokenRequired]

/**
 * One property off a value of unknown shape.
 *
 * Deliberately unguarded: `?.` already answers `undefined` for `null` and for `undefined`, and reading a missing key
 * off a string or a number answers `undefined` too. A `typeof value === 'object'` test in front of it would change
 * nothing a caller can observe, since only the services' own error payloads reach here, so the check is left out
 * rather than written and never exercised.
 */
const prop = (value: unknown, key: string): unknown => (value as Record<string, unknown> | undefined)?.[key]

/**
 * The status behind a urql error, or undefined when the failure never reached the server (DNS, offline, aborted
 * request).
 */
export const statusOf = (error: CombinedError | undefined): number | undefined => {
  if (error === undefined) return undefined

  const responseStatus = prop(error.response, 'status')
  if (typeof responseStatus === 'number') return responseStatus

  const extensionHttp = prop(prop(error.graphQLErrors[0]?.extensions, 'http'), 'status')
  return typeof extensionHttp === 'number' ? extensionHttp : undefined
}

/** `extensions.code` of the first GraphQL error, when there is one and it is a string. */
export const codeOf = (error: CombinedError | undefined): string | undefined => {
  const code = prop(error?.graphQLErrors[0]?.extensions, 'code')
  return typeof code === 'string' ? code : undefined
}

/**
 * The access token is gone: 498, or the resource service's `UNAUTHENTICATED` (which a resolver raises inside a 200
 * response when the session vanished between authentication and the read). A refresh can fix it.
 */
export const isAuthExpired = (error: CombinedError | undefined): boolean =>
  statusOf(error) === HTTP.invalidToken || codeOf(error) === ERROR_CODE.unauthenticated

/** The session is over and no refresh can bring it back: a status above, or the resource service's `FORBIDDEN`. */
export const isSessionGone = (error: CombinedError | undefined): boolean =>
  SESSION_GONE.includes(statusOf(error)) || codeOf(error) === ERROR_CODE.forbidden

/**
 * A rate limit: the refresh service answers 429, the resource service `RATE_LIMITED`. Nothing says the session is
 * over, so a refresh that meets one backs off instead of ending it.
 */
export const isRateLimited = (error: CombinedError | undefined): boolean =>
  statusOf(error) === HTTP.tooManyRequests || codeOf(error) === ERROR_CODE.rateLimited

/**
 * A fault on the server's side of the wire: 500 and above, a gateway's 502, 503 and 504 included (a service restarting
 * during a deploy, a database that is down, nginx with no upstream). Nothing judged the session.
 */
export const isServerFault = (error: CombinedError | undefined): boolean => (statusOf(error) ?? 0) >= HTTP.internal

/**
 * The refresh the service answered with "another request of yours just rotated this token, send it again": the
 * loser of a multi-tab race, which is ordinary use rather than a dead session.
 *
 * Matched on the code alone and not on the 409 beside it: the status is what nginx and the browser act on, the code
 * is what this client branches on, and a proxy that rewrites the status must not be able to turn a retry into a
 * logout. The service raising it is same-origin, so nothing else can put this code on the wire.
 */
export const isRefreshRaceRetry = (error: CombinedError | undefined): boolean => codeOf(error) === ERROR_CODE.refreshRaceRetry
