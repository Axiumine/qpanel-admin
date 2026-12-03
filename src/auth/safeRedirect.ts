/** Where an admin lands when there is nowhere better. */
export const HOME_PATH = '/'

/** The pages an admin leaves by signing in: sending one back to them would show the same form again. */
const SIGN_IN_PATHS: readonly string[] = ['/login', '/setup']

/**
 * The address to go to after signing in, out of a `?redirect=` that anyone can write.
 *
 * The router's guard writes it (`location.href` of the page that was refused), but so can a link in an email: it is
 * input. An absolute URL, a protocol-relative `//host`, `/\host` and `/<tab>/host` (a browser drops the tab and reads
 * `//host`) would all send a freshly signed-in admin to another site, with the page's trust. So the candidate is
 * resolved against this page's own origin, by the parser the browser will use, and anything that lands elsewhere, or
 * does not parse, is replaced by the home page. What is returned is the path, query and hash of the *parsed* URL, never
 * the candidate's own text.
 *
 * That path must start with exactly one slash. `/.//host` stays on this origin and parses to the path `//host`, which read
 * again on its own names another site; a `blob:` URL of this origin has a whole address as its path.
 */
export const safeRedirect = (candidate: string | undefined): string => {
  if (candidate === undefined || !URL.canParse(candidate, window.location.origin)) return HOME_PATH

  const url = new URL(candidate, window.location.origin)
  if (url.origin !== window.location.origin || SIGN_IN_PATHS.includes(url.pathname)) return HOME_PATH
  if (!url.pathname.startsWith('/') || url.pathname.startsWith('//')) return HOME_PATH

  return `${url.pathname}${url.search}${url.hash}`
}
