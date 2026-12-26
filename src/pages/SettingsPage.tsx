import { PASSWORD_MIN_LENGTH } from '@axiumine/qpanel-common/auth/credentials'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactNode } from 'react'
import { useId } from 'react'
import { useForm } from 'react-hook-form'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ChangePasswordDocument } from '@/api/operations/adminResource/changePassword'
import { RequestEmailChangeDocument } from '@/api/operations/adminResource/requestEmailChange'
import {
  changePasswordFailure,
  CURRENT_PASSWORD_WRONG,
  emailChangeFailure,
  emailChangeRequested,
  NEW_EMAIL_REFUSED,
  PASSWORD_POLICY_REFUSED,
  passwordChanged
} from '@/auth/accountMessages'
import { leaveSession } from '@/auth/leaveSession'
import type {
  ChangeEmailFormInput,
  ChangeEmailFormValues,
  ChangePasswordFormInput,
  ChangePasswordFormValues
} from '@/auth/schemas'
import { changeEmailSchema, createChangePasswordSchema } from '@/auth/schemas'
import { useSession } from '@/auth/session'
import { IsoImageList } from '@/components/isoImages/IsoImageList'
import { Button } from '@/components/ui/Button'
import { SaveButton } from '@/components/ui/FormButtons'
import { IconMail } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import { useToasts } from '@/lib/toasts'
import { useSaveFailure } from '@/lib/useSaveFailure'

/**
 * ⚠️ A reset **with values**, never a bare `reset()`. The bare one empties the inputs through `form.reset()`, which React does not
 * see: it still remembers the last value typed, and typing or pasting that same value again (a password manager filling the same
 * password after a refusal) raises no change event, so the form would read the field as empty. Writing the values is seen.
 */
const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }
const EMPTY_EMAIL_CHANGE = { newEmail: '', currentPassword: '' }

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
  const toasts = useToasts()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<ChangePasswordFormInput, unknown, ChangePasswordFormValues>({
    resolver: zodResolver(createChangePasswordSchema(session?.email ?? null))
  })
  /** Says why the service refused the last try, on the field too where one is named. A change that worked has a toast of its own. */
  const report = useSaveFailure((refusal) => {
    if (refusal === CURRENT_PASSWORD_WRONG) setError('currentPassword', { message: refusal })
    if (refusal === PASSWORD_POLICY_REFUSED) setError('newPassword', { message: refusal })
  })

  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    report(null)

    const result = await client
      .mutation(ChangePasswordDocument, { currentPassword, newPassword }, CTX_ADMIN_RESOURCE)
      .toPromise()
    const change = result.data?.changePassword
    reset(EMPTY_PASSWORDS)

    if (change === undefined) {
      report(changePasswordFailure(result.error))
      return
    }

    if (change.signedOut) {
      leaveSession()
      return
    }

    toasts.show({ message: passwordChanged(change.endedSessions) })
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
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
      <SaveButton label="Save new password" disabled={isSubmitting} />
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
  const toasts = useToasts()

  const {
    register,
    handleSubmit,
    reset,
    resetField,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<ChangeEmailFormInput, unknown, ChangeEmailFormValues>({
    resolver: zodResolver(changeEmailSchema),
    // ⚠️ `resetField` puts a field back to its default. With none it leaves `undefined`, which zod refuses in its own words.
    defaultValues: EMPTY_EMAIL_CHANGE
  })
  /** Says why the service refused the last try, on the field too where one is named. A request that worked has a toast of its own. */
  const report = useSaveFailure((refusal) => {
    if (refusal === CURRENT_PASSWORD_WRONG) setError('currentPassword', { message: refusal })
    if (refusal === NEW_EMAIL_REFUSED) setError('newEmail', { message: refusal })
  })

  const submit = handleSubmit(async ({ newEmail, currentPassword }) => {
    report(null)

    const result = await client
      .mutation(RequestEmailChangeDocument, { newEmail, currentPassword }, CTX_ADMIN_RESOURCE)
      .toPromise()

    if (result.data?.requestEmailChange !== true) {
      resetField('currentPassword')
      report(emailChangeFailure(result.error))
      return
    }

    reset(EMPTY_EMAIL_CHANGE)
    toasts.show({ message: emailChangeRequested(newEmail) })
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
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
      {/* Nothing is saved by this one: the address changes when the mailed link is opened. Its word says what the press does. */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          <IconMail />
          Send link
        </Button>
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

/** `/settings`, the General tab: the password and the email address of the one admin, and the ISO images of the servers. */
export const SettingsPage = () => (
  <div className="flex flex-col gap-6">
    <h1 className="text-2xl font-semibold">Settings</h1>
    <div className="card-grid">
      <SettingsSection title="Change password">
        <ChangePasswordForm />
      </SettingsSection>
      <SettingsSection title="Change email address">
        <ChangeEmailForm />
      </SettingsSection>
      <SettingsSection title="ISO images">
        <IsoImageList />
      </SettingsSection>
    </div>
  </div>
)
