import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useClient, useQuery } from 'urql'

import { CTX_PUBLIC_AUTHORIZATION } from '@/api/endpoints'
import { LoginAdminDocument } from '@/api/operations/publicAuthorization/loginAdmin'
import { SetupStatusDocument } from '@/api/operations/publicAuthorization/setupStatus'
import { setAccessToken } from '@/api/tokenStore'
import { safeRedirect } from '@/auth/safeRedirect'
import type { LoginFormInput, LoginFormValues } from '@/auth/schemas'
import { loginSchema } from '@/auth/schemas'
import { setSession } from '@/auth/session'
import { loginFailureMessage, SIGN_OUT_UNCONFIRMED } from '@/auth/signInMessages'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { IconLogIn } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import { useToasts } from '@/lib/toasts'
import { useErrorToast } from '@/lib/useErrorToast'

const LoginForm = () => {
  const client = useClient()
  const router = useRouter()
  // The `?redirect=` the router already parsed and validated for this route (`validateLoginSearch`).
  const redirect = useRouterState({ select: (state) => state.location.search.redirect })
  // And its `?signout=`, which is there when a sign-out that led here was not confirmed. Only its presence is read.
  const signOut = useRouterState({ select: (state) => state.location.search.signout })
  const report = useErrorToast()
  const toasts = useToasts()

  // Said once and left up: it tells what to do after logging in, when this page is gone.
  useEffect(() => {
    if (signOut !== undefined) toasts.show({ message: SIGN_OUT_UNCONFIRMED, tone: 'error' })
  }, [signOut, toasts])

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormInput, unknown, LoginFormValues>({
    resolver: zodResolver(loginSchema),
    // ⚠️ `resetField` puts a field back to its default. With none it leaves `undefined`, which zod refuses in its own words.
    defaultValues: { email: '', password: '', rememberMe: false }
  })

  const submit = handleSubmit(async ({ email, password, rememberMe }) => {
    report(null)

    // `toPromise()` and no `useMutation`: the hook keeps the last result in component state, and this result holds the
    // access token. Here it lives in this function's scope until the token store has it, and nowhere else.
    const result = await client
      .mutation(LoginAdminDocument, { email, password, rememberMe }, CTX_PUBLIC_AUTHORIZATION)
      .toPromise()
    const accessToken = result.data?.loginAdmin.accessToken

    if (accessToken === undefined) {
      report(loginFailureMessage(result.error))
      // A refused password is not worth keeping on screen, or in the field's state, for the next try.
      resetField('password')
      return
    }

    setAccessToken(accessToken)
    setSession({ email })
    router.history.push(safeRedirect(redirect))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <TextField label="Email" type="email" autoComplete="username" error={errors.email?.message} {...register('email')} />
      <PasswordField
        label="Password"
        subject="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <CheckboxField label="Keep me signed in for 30 days" {...register('rememberMe')} />
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          <IconLogIn />
          Login
        </Button>
      </div>
    </form>
  )
}

/**
 * The login page.
 *
 * Which of the two forms to show is the service's call, not the page's: while `setupStatus` says there is no admin
 * yet, the only thing to do here is the first-run setup, so the page sends the visitor there. A failed status check
 * (the service is down, the network is) shows the form anyway: the form is the safe default, and its own submit will say
 * what is wrong.
 */
export const LoginPage = () => {
  const [status] = useQuery({ query: SetupStatusDocument, context: CTX_PUBLIC_AUTHORIZATION, requestPolicy: 'network-only' })

  if (status.fetching) {
    return (
      <AuthLayout title="Log in">
        <p role="status" className="text-ink-muted">
          Checking the instance…
        </p>
      </AuthLayout>
    )
  }

  if (status.data?.setupStatus.adminExists === false) return <Navigate to="/setup" replace />

  return (
    <AuthLayout title="Log in">
      <LoginForm />
    </AuthLayout>
  )
}
