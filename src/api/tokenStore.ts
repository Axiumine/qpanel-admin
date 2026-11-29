/**
 * The access token, in memory only.
 *
 * Never localStorage, never sessionStorage, never a readable cookie: a token that JavaScript can read from storage
 * is a token that any successful XSS can exfiltrate, and it survives the tab that leaked it. Keeping it in a
 * module-scoped variable means a page reload loses it, which is exactly the behaviour the refresh flow is built
 * around. The refresh token itself is a signed httpOnly cookie this code cannot see at all, so a reload re-mints
 * the access token from the cookie and nothing was ever persisted client-side.
 *
 * It leaves this module for one other place: the open sibling tabs, in memory too (`src/api/tabLink.ts`).
 */
let accessToken: string | null = null
let epoch = 0

export const getAccessToken = (): string | null => accessToken

export const setAccessToken = (token: string): void => {
  accessToken = token
}

/** Drops the token: a sign-out, or a session that has ended. */
export const clearAccessToken = (): void => {
  accessToken = null
  epoch += 1
}

/** How many times this page load has dropped its token. A different answer means the session has ended since it was read. */
export const getTokenEpoch = (): number => epoch
