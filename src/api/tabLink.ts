import { getAccessToken, getTokenEpoch, setAccessToken } from '@/api/tokenStore'
import { delay } from '@/lib/delay'

/**
 * What the tabs of one browser do about the session they share.
 *
 * Every tab presents the same refresh cookie, and each rotation deletes the access token minted by the one before it. Tabs
 * that refresh on their own therefore keep invalidating each other and spend the login's hourly allowance of rotations. So
 * one tab refreshes at a time (the Web Locks API) and tells the others the token it got (a `BroadcastChannel`).
 *
 * ⚠️ **The token still lives in memory only.** A channel message is delivered to the pages of this origin that are open at
 * that moment and is kept nowhere: not in storage, not in an address, not in a log. This is the one place it leaves the
 * token store for another tab.
 *
 * ⚠️ **A sign-out, or a session that ended, is never undone by a late message**: a tab that has dropped its token takes
 * none from a sibling until it holds one of its own again.
 *
 * ⚠️ **A sign-out is told to the other tabs**, which would otherwise sit signed in on a session that no longer exists until their
 * next request fails. The message carries nothing: each tab that hears it leaves the session on its own (`onSignOut`).
 *
 * A browser without either API (and jsdom) gets what a lone tab gets: it refreshes when it needs to, and waits for nobody.
 */

/** The name of the one lock. Locks, like channels, are scoped to this origin by the browser. */
export const REFRESH_LOCK = 'qpanel:refresh'

/** The name of the one channel. */
export const TOKEN_CHANNEL = 'qpanel:session'

/** How long a tab that has just taken the lock listens before it acts. */
export const SETTLE_MS = 50

/** The kind of message that carries the access token a tab has just minted. */
const MESSAGE_TYPE = 'access-token'

/** The kind of message that says this tab has signed out. It holds nothing else. */
const SIGN_OUT_TYPE = 'sign-out'

/** The shape of a token (the service mints a uuid). Nothing else is taken, and so nothing else reaches a header. */
const TOKEN = /^[\w-]{1,128}$/

/** The part of the Web Locks API used here. */
export interface TabLocks {
  request: <T>(name: string, task: () => Promise<T>) => Promise<T>
}

/** The part of a `BroadcastChannel` used here. */
export interface TabChannel {
  postMessage: (message: unknown) => void
  addEventListener: (type: 'message', listener: (event: { readonly data: unknown }) => void) => void
}

export interface TabApis {
  locks?: TabLocks | undefined
  channel?: TabChannel | undefined
}

export interface TabLink {
  /** Runs `task` while no other tab runs one: at once where the browser has no Web Locks. */
  exclusively: <T>(task: () => Promise<T>) => Promise<T>
  /** Tells the sibling tabs the access token this tab has just minted. */
  share: (accessToken: string) => void
  /** Tells the sibling tabs that this one has signed out: each answers with its own `onSignOut`. */
  announceSignOut: () => void
  /**
   * For a tab with no token of its own: the function answered says which token a sibling has sent since this call, or
   * `null`.
   */
  watch: () => () => string | null
}

/** What a tab does when a sibling says it has signed out. Without one the message is ignored. */
export interface TabHandlers {
  onSignOut?: (() => void) | undefined
}

/** `true` for the message of a sign-out, and for nothing else: the message is input like any other. */
const isSignOut = (data: unknown): boolean => ((data ?? {}) as { type?: unknown }).type === SIGN_OUT_TYPE

/** The token a message carries, or `null` for anything that is not one: the message is input like any other. */
const tokenOf = (data: unknown): string | null => {
  const { type, accessToken } = (data ?? {}) as { type?: unknown; accessToken?: unknown }

  return type === MESSAGE_TYPE && typeof accessToken === 'string' && TOKEN.test(accessToken) ? accessToken : null
}

/** This page's link to its sibling tabs. One per page load: `main.tsx` hands the same one to everything that refreshes. */
export const createTabLink = ({ locks, channel }: TabApis = {}, { onSignOut }: TabHandlers = {}): TabLink => {
  const openedAt = getTokenEpoch()
  let waiting: string | null = null

  channel?.addEventListener('message', ({ data }) => {
    if (isSignOut(data)) {
      onSignOut?.()
      return
    }

    const accessToken = tokenOf(data)
    if (accessToken === null) return

    // A signed-in tab follows: the token it holds died with the rotation that minted this one.
    if (getAccessToken() !== null) {
      setAccessToken(accessToken)
      return
    }

    // A tab with no token yet keeps it for the refresh that is waiting. One that has dropped its token does not.
    if (getTokenEpoch() === openedAt) waiting = accessToken
  })

  return {
    exclusively: (task) =>
      locks === undefined
        ? task()
        : locks.request(REFRESH_LOCK, async () => {
            // The tab that held the lock posted its token before it let go: this gives that message the time to arrive.
            // One that is later still costs one more rotation, whose token is shared in turn.
            await delay(SETTLE_MS)
            return task()
          }),

    share: (accessToken) => channel?.postMessage({ type: MESSAGE_TYPE, accessToken }),

    announceSignOut: () => channel?.postMessage({ type: SIGN_OUT_TYPE }),

    watch: () => {
      const before = waiting
      return () => (waiting === before ? null : waiting)
    }
  }
}

/** The part of the browser's global scope the link is made from. Either API may be missing in an old browser. */
export interface TabScope {
  navigator: { locks?: TabLocks | undefined }
  BroadcastChannel?: (new (name: string) => TabChannel) | undefined
}

/** What this browser offers: the lock manager and an open channel, each only if it has it. */
export const browserTabApis = ({ navigator, BroadcastChannel }: TabScope): TabApis => ({
  locks: navigator.locks,
  channel: BroadcastChannel === undefined ? undefined : new BroadcastChannel(TOKEN_CHANNEL)
})
