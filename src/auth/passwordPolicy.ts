// TODO(common): move to qpanel-common 0.3.0 (browser-safe, with the services' copy). This is `checkPassword` of
// qpanel-admin-authenticated-resource (`src/modules/account/credentials.mts`), which copies qpanel-public-authorization's
// `src/lib/auth/credentials.mts`: change the three together, or not at all. Only the byte count differs: `TextEncoder`, not Node's
// `Buffer`, and the email may be unknown.

/**
 * The password policy of the admin account, which guards a credential vault and has exactly one user:
 *
 * - at least 12 characters (code points),
 * - at most 72 bytes of UTF-8, because bcrypt reads no further: a longer password would be silently cut, and two passwords that
 *   differ only after byte 72 would be the same password,
 * - at least three of the four classes: lower-case letters, upper-case letters, digits, anything else,
 * - not containing the part of the email before the `@` (when it has at least four characters).
 *
 * The services are the authority and enforce all of it; the SPA checks it first so that a typo does not spend one of their rate
 * limits, and says the same sentences.
 */
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_BYTES = 72
export const PASSWORD_MIN_CLASSES = 3
const EMAIL_NAME_MIN_LENGTH = 4

const CLASSES = [/\p{Ll}/u, /\p{Lu}/u, /\p{Nd}/u, /[^\p{L}\p{Nd}]/u]

/**
 * The first rule `password` breaks, as a sentence for the person choosing it, or `null` when it passes. `email` is the admin's
 * address as the service keeps it (trimmed, lower-case), or `null` while it is not known (after a session restore, until `me`
 * answers): the name rule is then left to the service, which answers `WEAK_PASSWORD`.
 */
export const checkPassword = (password: string, email: string | null): string | null => {
  if ([...password].length < PASSWORD_MIN_LENGTH) {
    return `The password must be at least ${String(PASSWORD_MIN_LENGTH)} characters long.`
  }
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `The password must be at most ${String(PASSWORD_MAX_BYTES)} bytes long (about ${String(PASSWORD_MAX_BYTES)} letters and digits).`
  }
  if (CLASSES.filter((characterClass) => characterClass.test(password)).length < PASSWORD_MIN_CLASSES) {
    return 'The password must mix at least three of: lower-case letters, upper-case letters, digits and symbols.'
  }
  if (email !== null) {
    const name = email.slice(0, email.indexOf('@'))

    if (name.length >= EMAIL_NAME_MIN_LENGTH && password.toLowerCase().includes(name)) {
      return 'The password must not contain the name part of your email address.'
    }
  }

  return null
}
