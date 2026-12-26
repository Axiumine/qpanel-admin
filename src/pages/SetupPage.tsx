import { PASSWORD_MIN_LENGTH } from '@axiumine/qpanel-common/auth/credentials'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useClient, useQuery } from 'urql'

import { CTX_PUBLIC_AUTHORIZATION } from '@/api/endpoints'
import { SetupAdminDocument } from '@/api/operations/publicAuthorization/setupAdmin'
import { SetupStatusDocument } from '@/api/operations/publicAuthorization/setupStatus'
import { setAccessToken } from '@/api/tokenStore'
import { HOME_PATH } from '@/auth/safeRedirect'
import type { SetupFormInput, SetupFormValues } from '@/auth/schemas'
import { setupSchema } from '@/auth/schemas'
import { setSession } from '@/auth/session'
import { SETUP_TOKEN_REFUSED, setupFailure } from '@/auth/signInMessages'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { SaveButton } from '@/components/ui/FormButtons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import { useErrorToast } from '@/lib/useErrorToast'

const SetupForm = () => {
  const client = useClient()
  const router = useRouter()
  const report = useErrorToast()
  /** The service says the admin is there already: the page points to the login. */
  const [adminExists, setAdminExists] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<SetupFormInput, unknown, SetupFormValues>({
    resolver: zodResolver(setupSchema),
    // ⚠️ `resetField` puts a field back to its default. With none it leaves `undefined`, which zod refuses in its own words.
    defaultValues: { email: '', password: '', confirmPassword: '', setupToken: '' }
  })

  const submit = handleSubmit(async ({ email, password, setupToken }) => {
    report(null)
    setAdminExists(false)

    // As on the login form: `toPromise()`, so the access token in the answer never sits in a hook's state.
    const result = await client
      .mutation(SetupAdminDocument, { email, password, setupToken }, CTX_PUBLIC_AUTHORIZATION)
      .toPromise()
    const accessToken = result.data?.setupAdmin.accessToken

    if (accessToken === undefined) {
      const refused = setupFailure(result.error)
      // The password and the token are not kept for the next try: a refused token is spent as far as the form cares.
      resetField('password')
      resetField('confirmPassword')
      resetField('setupToken')
      report(refused.message)
      setAdminExists(refused.adminExists)
      // The one refusal that names its field. After the reset, which would take the error away.
      if (refused.message === SETUP_TOKEN_REFUSED) setError('setupToken', { message: refused.message })
      return
    }

    // Setup also logs in: the account exists and the session is open, so the admin goes straight to the dashboard.
    setAccessToken(accessToken)
    setSession({ email })
    router.history.push(HOME_PATH)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-ink-muted">Create the one admin account of this instance.</p>
      {adminExists ? (
        <Link to="/login" className="text-sm text-brand underline">
          Go to the login page
        </Link>
      ) : null}
      <TextField label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register('email')} />
      <PasswordField
        label="Password"
        subject="password"
        autoComplete="new-password"
        hint={`At least ${String(PASSWORD_MIN_LENGTH)} characters, mixing three of: lower-case letters, upper-case letters, digits and symbols.`}
        error={errors.password?.message}
        {...register('password')}
      />
      <PasswordField
        label="Repeat the password"
        subject="repeated password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      <PasswordField
        label="Setup token"
        subject="setup token"
        autoComplete="off"
        hint="A code that only the person who runs the server can see. Copy it from the log of the public authorization service."
        error={errors.setupToken?.message}
        {...register('setupToken')}
      />
      <SaveButton label="Save the admin account" disabled={isSubmitting} />
    </form>
  )
}

/**
 * The first-run setup page.
 *
 * It exists only while the instance has no admin: once `setupStatus` says there is one, this page has nothing to offer
 * and the visitor goes to the login page. As on the login page, a failed status check shows the form anyway: the
 * service enforces the rule (409 for an existing admin), and a form that hid itself on a hiccup would leave a fresh
 * instance with nowhere to start.
 */
export const SetupPage = () => {
  const [status] = useQuery({ query: SetupStatusDocument, context: CTX_PUBLIC_AUTHORIZATION, requestPolicy: 'network-only' })

  if (status.fetching) {
    return (
      <AuthLayout title="First-run setup">
        <p role="status" className="text-ink-muted">
          Checking the instance…
        </p>
      </AuthLayout>
    )
  }

  if (status.data?.setupStatus.adminExists === true) return <Navigate to="/login" replace />

  return (
    <AuthLayout title="First-run setup">
      <SetupForm />
    </AuthLayout>
  )
}
