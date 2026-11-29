import { clearAccessToken } from '@/api/tokenStore'
import { clearSession } from '@/auth/session'

/** Where an admin without a session lands. */
export const LOGIN_PATH = '/login'

/** The login page, told that the server did not confirm the sign-out that led there. The page has its own sentence for it. */
export const UNCONFIRMED_SIGN_OUT_PATH = `${LOGIN_PATH}?signout=unconfirmed`

let signOutUnconfirmed = false

/**
 * Whether a sign-out has been asked for that the server has not confirmed. `useSignOut` sets it before it calls and clears
 * it on a `true` answer. While it is set, every departure says so, whoever asks for it: a session can end under the
 * sign-out itself (its refresh refused), and that departure must not load the login page without the notice.
 */
export const setSignOutUnconfirmed = (unconfirmed: boolean): void => {
  signOutUnconfirmed = unconfirmed
}

/**
 * Drops everything the browser holds about the admin and returns to the login page.
 *
 * ⚠️ **`location.assign`, not a router navigation, and the reload is the point.** The urql client is a module
 * singleton built once per page load, and `cacheExchange` is a document cache keyed by query and variables: nothing
 * about it is keyed by *who asked*. Clearing the token and the session leaves every cached result standing, so a
 * second sign-in inside the same page load could be served the previous session's rows. A full load rebuilds every
 * module at once (the cache, the token store, the session store, and anything a later feature parks at module
 * scope), which makes this correct by construction rather than a list of stores somebody has to remember to extend.
 *
 * The state is cleared first, because `assign` is asynchronous: anything rendering between the call and the unload
 * must see a signed-out app, not an identity with no session behind it.
 */
export const leaveSession = (): void => {
  clearAccessToken()
  clearSession()
  window.location.assign(signOutUnconfirmed ? UNCONFIRMED_SIGN_OUT_PATH : LOGIN_PATH)
}
