import { zodResolver } from '@hookform/resolvers/zod'
import { PASSWORD_MIN_LENGTH } from '@thedoctorweb_agency/qpanel-common/auth/credentials'
import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ChangePasswordDocument } from '@/api/operations/adminResource/changePassword'
import { RequestEmailChangeDocument } from '@/api/operations/adminResource/requestEmailChange'
import { changePasswordFailure, emailChangeFailure, emailChangeRequested, passwordChanged } from '@/auth/accountMessages'
import { leaveSession } from '@/auth/leaveSession'
import type {
  ChangeEmailFormInput,
  ChangeEmailFormValues,
  ChangePasswordFormInput,
  ChangePasswordFormValues
} from '@/auth/schemas'
import { changeEmailSchema, createChangePasswordSchema } from '@/auth/schemas'
import { useSession } from '@/auth/session'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconKey, IconMail } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'

/**
 * ⚠️ A reset **with values**, never a bare `reset()`. The bare one empties the inputs through `form.reset()`, which React does not
 * see: it still remembers the last value typed, and typing or pasting that same value again (a password manager filling the same
 * password after a refusal) raises no change event, so the form would read the field as empty. Writing the values is seen.
 */
const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }
const EMPTY_EMAIL_CHANGE = { newEmail: '', currentPassword: '' }

/** What a form says after the service answered: a failure in the red box, a success in plain text. */
interface Answer {
  readonly message: string
  readonly failed: boolean
}

const AnswerLine = ({ answer }: { answer: Answer | null }) => {
  if (answer === null) return null

  return answer.failed ? (
    <FormError message={answer.message} />
  ) : (
    <p role="status" className="text-sm">
      {answer.message}
    </p>
  )
}

/**
 * Three password fields, and every answer empties all three, the right answer and the wrong one alike: a password does not stay
 * on screen, or in the form's state, for the next try. Sent with `toPromise()` and not `useMutation`, whose result would keep the
 * mutation's variables in component state.
 *
 * If the service says this session ended too (`signedOut`: a session minted before it carried its login family cannot be spared)
 * the admin leaves as for any sign-out, a full page load to the login page.
 */
const ChangePasswordForm = () => {
  const client = useClient()
  const session = useSession()
  const [answer, setAnswer] = useState<Answer | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ChangePasswordFormInput, unknown, ChangePasswordFormValues>({
    resolver: zodResolver(createChangePasswordSchema(session?.email ?? null))
  })

  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setAnswer(null)

    const result = await client
      .mutation(ChangePasswordDocument, { currentPassword, newPassword }, CTX_ADMIN_RESOURCE)
      .toPromise()
    const change = result.data?.changePassword
    reset(EMPTY_PASSWORDS)

    if (change === undefined) {
      setAnswer({ message: changePasswordFailure(result.error), failed: true })
      return
    }

    if (change.signedOut) {
      leaveSession()
      return
    }

    setAnswer({ message: passwordChanged(change.endedSessions), failed: false })
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <AnswerLine answer={answer} />
      <PasswordField
        label="Current password"
        subject="current password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordField
        label="New password"
        subject="new password"
        autoComplete="new-password"
        hint={`At least ${String(PASSWORD_MIN_LENGTH)} characters, mixing three of: lower-case letters, upper-case letters, digits and symbols.`}
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <PasswordField
        label="Repeat the new password"
        subject="repeated new password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <div>
        <IconButton type="submit" variant="primary" label="Change password" disabled={isSubmitting}>
          <IconKey />
        </IconButton>
      </div>
    </form>
  )
}

/**
 * The address changes only when the link mailed to the new one is opened, so a request that worked says where to look and that
 * nothing has changed yet. The password field is emptied after every answer; the new address stays after a refusal, so that
 * fixing it is a retype of one field, and goes with the rest of the form after a success.
 */
const ChangeEmailForm = () => {
  const client = useClient()
  const [answer, setAnswer] = useState<Answer | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<ChangeEmailFormInput, unknown, ChangeEmailFormValues>({ resolver: zodResolver(changeEmailSchema) })

  const submit = handleSubmit(async ({ newEmail, currentPassword }) => {
    setAnswer(null)

    const result = await client
      .mutation(RequestEmailChangeDocument, { newEmail, currentPassword }, CTX_ADMIN_RESOURCE)
      .toPromise()

    if (result.data?.requestEmailChange !== true) {
      resetField('currentPassword')
      setAnswer({ message: emailChangeFailure(result.error), failed: true })
      return
    }

    reset(EMPTY_EMAIL_CHANGE)
    setAnswer({ message: emailChangeRequested(newEmail), failed: false })
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <AnswerLine answer={answer} />
      <TextField
        label="New email address"
        type="email"
        autoComplete="email"
        error={errors.newEmail?.message}
        {...register('newEmail')}
      />
      <PasswordField
        label="Current password"
        subject="password for the email change"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <div>
        <IconButton type="submit" variant="primary" label="Send the confirmation link" disabled={isSubmitting}>
          <IconMail />
        </IconButton>
      </div>
    </form>
  )
}

const SettingsSection = ({ title, children }: { title: string; children: ReactNode }) => {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <h2 id={headingId} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** The account settings of the one admin: the password and the email address. */
export const SettingsPage = () => (
  <div className="flex max-w-xl flex-col gap-6">
    <h1 className="text-2xl font-semibold">Settings</h1>
    <SettingsSection title="Change password">
      <ChangePasswordForm />
    </SettingsSection>
    <SettingsSection title="Change email address">
      <ChangeEmailForm />
    </SettingsSection>
  </div>
)
