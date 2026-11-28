import { z } from 'zod'

/**
 * The shape of an email address as the service keeps it: trimmed, lower-case, one `@`, a dot in the domain, no
 * whitespace, at most 254 characters (RFC 5321). The same expression the service uses, so the form refuses nothing the
 * service would take and takes nothing it would refuse.
 */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_MAX_LENGTH = 254

/**
 * The admin password policy of `qpanel-public-authorization` (`src/lib/auth/credentials.mts`), checked here so a typo
 * does not spend one of the setup endpoint's few attempts per address. ⚠️ A copy: the service stays the authority and
 * answers its own sentence for anything this misses (the name part of the email must not appear in the password).
 */
export const PASSWORD_MIN_LENGTH = 12
export const PASSWORD_MAX_BYTES = 72
export const PASSWORD_MIN_CLASSES = 3
const PASSWORD_CLASSES = [/\p{Ll}/u, /\p{Lu}/u, /\p{Nd}/u, /[^\p{L}\p{Nd}]/u]

/** What the sign-in forms ask for the email: the address, in the form the service normalises it to. */
const normalisedEmail = z.string().trim().toLowerCase()

/**
 * Login asks only that the fields are filled in. A format check on the login form would turn "this is not an email
 * address" into a thing the form can say about the credentials, and a password is checked by the service alone.
 */
export const loginSchema = z.object({
  email: normalisedEmail.min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
  rememberMe: z.boolean()
})

export type LoginFormInput = z.input<typeof loginSchema>
export type LoginFormValues = z.output<typeof loginSchema>

export const setupSchema = z.object({
  email: normalisedEmail
    .max(EMAIL_MAX_LENGTH, 'Enter a valid email address.')
    .regex(EMAIL_SHAPE, 'Enter a valid email address.'),
  // `abort: true` on every rule: the first one that fails is the only one said, in the order a person fixes them in.
  password: z
    .string()
    .refine((password) => [...password].length >= PASSWORD_MIN_LENGTH, {
      error: `The password must be at least ${String(PASSWORD_MIN_LENGTH)} characters long.`,
      abort: true
    })
    .refine((password) => new TextEncoder().encode(password).length <= PASSWORD_MAX_BYTES, {
      error: `The password must be at most ${String(PASSWORD_MAX_BYTES)} bytes long (about ${String(PASSWORD_MAX_BYTES)} letters and digits).`,
      abort: true
    })
    .refine(
      (password) => PASSWORD_CLASSES.filter((passwordClass) => passwordClass.test(password)).length >= PASSWORD_MIN_CLASSES,
      {
        error: 'The password must mix at least three of: lower-case letters, upper-case letters, digits and symbols.',
        abort: true
      }
    ),
  setupToken: z.string().trim().min(1, 'Enter the setup token.')
})

export type SetupFormInput = z.input<typeof setupSchema>
export type SetupFormValues = z.output<typeof setupSchema>
