import { checkPassword } from '@thedoctorweb_agency/qpanel-common/auth/credentials'
import { z } from 'zod'

/**
 * The shape of an email address as the service keeps it: trimmed, lower-case, one `@`, a dot in the domain, no
 * whitespace, at most 254 characters (RFC 5321). The same expression the service uses, so the form refuses nothing the
 * service would take and takes nothing it would refuse.
 */
export const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const EMAIL_MAX_LENGTH = 254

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

/**
 * An address the admin types as a new one, in the form the service keeps it. Shared by the setup form and the change-email form.
 */
const emailAddress = normalisedEmail
  .max(EMAIL_MAX_LENGTH, 'Enter a valid email address.')
  .regex(EMAIL_SHAPE, 'Enter a valid email address.')

/**
 * The password policy of the admin account (qpanel-common's `checkPassword`, the one the services enforce) as a field. One issue at
 * most: the first rule broken, in the order a person fixes them in. `email` is the admin's, as the service keeps it, when it is known
 * and the form is about the account that has one; without it (`String()`, an empty address) the library reads no name in it, and the
 * name rule is left to the service, which answers `WEAK_PASSWORD`.
 */
const policyPassword = (email: string | null) =>
  z.string().superRefine((password, context) => {
    const message = checkPassword(password, email ?? String())

    if (message !== null) context.addIssue(message)
  })

const currentPasswordField = z.string().min(1, 'Enter your current password.')

/**
 * The setup form checks the policy before it sends, so a typo does not spend one of the setup endpoint's few attempts per
 * address. The email is not passed on: the name rule is the one thing left to the service, which answers its own sentence for it.
 * The confirmation is a typing check, as in the change-password form: a mistyped password would lock the only admin out.
 */
export const setupSchema = z
  .object({
    email: emailAddress,
    password: policyPassword(null),
    confirmPassword: z.string().min(1, 'Repeat the password.'),
    setupToken: z.string().trim().min(1, 'Enter the setup token.')
  })
  .refine((values) => values.password === values.confirmPassword, {
    error: 'The two passwords are not the same.',
    path: ['confirmPassword']
  })

export type SetupFormInput = z.input<typeof setupSchema>
export type SetupFormValues = z.output<typeof setupSchema>

/**
 * The change-password form. `email` is the admin's address when the session knows it, so that the name rule is checked here too;
 * the service enforces it either way. The confirmation is a typing check, not a credential: it is compared and dropped.
 */
export const createChangePasswordSchema = (email: string | null) =>
  z
    .object({
      currentPassword: currentPasswordField,
      newPassword: policyPassword(email),
      confirmPassword: z.string().min(1, 'Repeat the new password.')
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      error: 'The two new passwords are not the same.',
      path: ['confirmPassword']
    })

export type ChangePasswordFormInput = z.input<ReturnType<typeof createChangePasswordSchema>>
export type ChangePasswordFormValues = z.output<ReturnType<typeof createChangePasswordSchema>>

/** The change-email form: the address to move to, and the password that proves it is the admin asking. */
export const changeEmailSchema = z.object({ newEmail: emailAddress, currentPassword: currentPasswordField })

export type ChangeEmailFormInput = z.input<typeof changeEmailSchema>
export type ChangeEmailFormValues = z.output<typeof changeEmailSchema>
