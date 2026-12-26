import { useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { useClient } from 'urql'

import { CTX_PUBLIC_AUTHORIZATION } from '@/api/endpoints'
import { ConfirmEmailChangeDocument } from '@/api/operations/publicAuthorization/confirmEmailChange'
import { clearAccessToken } from '@/api/tokenStore'
import { CONFIRM_EMAIL_PATH, confirmEmailFailure, EMAIL_CHANGED, LINK_INVALID } from '@/auth/confirmEmail'
import { LOGIN_PATH } from '@/auth/leaveSession'
import { clearSession } from '@/auth/session'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconCheck, IconLogIn } from '@/components/ui/icons'
import { useErrorToast } from '@/lib/useErrorToast'

/**
 * A plain anchor, not the router's `Link`: this is the way out of the page, and it has to be a full page load. The
 * urql cache and every module variable are rebuilt by it, which is what `leaveSession` is for; here the token store and
 * the session are already cleared (the confirmation ended every session), so only the load is left to do.
 */
const LoginLink = () => (
  <IconButton asChild variant="primary" label="Go to the login page">
    <a href={LOGIN_PATH}>
      <IconLogIn />
    </a>
  </IconButton>
)

/** The link that cannot work: no token in the address, or one the service says confirms nothing. */
const DeadLink = ({ message }: { message: string }) => (
  <>
    <ContentError message={message} />
    <LoginLink />
  </>
)

const ConfirmPrompt = ({ token }: { token: string }) => {
  const client = useClient()
  const [pending, setPending] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const report = useErrorToast()
  /** Why the link cannot work, once the service has said it confirms nothing. */
  const [dead, setDead] = useState<string | null>(null)

  const confirm = async () => {
    setPending(true)
    report(null)

    // `toPromise()` and no `useMutation`, as on every form that sends a credential: the hook would keep the result, and
    // with it the operation and its variables, in component state.
    const result = await client.mutation(ConfirmEmailChangeDocument, { token }, CTX_PUBLIC_AUTHORIZATION).toPromise()

    if (result.data?.confirmEmailChange !== true) {
      const refused = confirmEmailFailure(result.error)
      if (refused.linkDead) setDead(refused.message)
      else report(refused.message)
      setPending(false)
      return
    }

    // The service ended every session of the admin, this tab's included, so what this tab holds is dead whether or not
    // there was one: the page works for a visitor who is signed in and for one who is not.
    clearAccessToken()
    clearSession()
    setConfirmed(true)
  }

  if (confirmed) {
    return (
      <>
        <p role="status">{EMAIL_CHANGED}</p>
        <LoginLink />
      </>
    )
  }

  if (dead !== null) return <DeadLink message={dead} />

  return (
    <>
      <p className="text-sm text-ink-muted">
        Confirming makes the address you asked for the address of this admin account, and signs the account out everywhere.
      </p>
      <IconButton variant="primary" label="Confirm new email address" disabled={pending} onClick={() => void confirm()}>
        <IconCheck />
      </IconButton>
    </>
  )
}

/**
 * The page behind the link mailed to the new address of an email change: `/confirm-email?token=<token>`.
 *
 * ⚠️ **The token is input, and a credential until it is used.** It is read once into component state, which is where
 * it stays until the button is pressed: not logged, not stored, not in the urql cache, and not in the address bar. The
 * effect below takes it out of the address as soon as the router has given it to the page, replacing the history entry
 * rather than adding one, so that it is not left in the back stack, in the tab's address, or in a `Referer`.
 *
 * ⚠️ **Opening the link confirms nothing.** A mail scanner, a link preview or a browser prefetch opens links that
 * nobody clicked, and a page that confirmed on load would spend the token on them. The visitor presses the button.
 *
 * Public: no guard, so it works for a visitor who is signed in and for one who is not. A reload after the token was
 * taken out of the address shows the dead-link sentence, which is true: that link was used up by the page it opened.
 */
export const ConfirmEmailPage = () => {
  const router = useRouter()
  // The `?token=` the router already parsed for this route (`validateConfirmEmailSearch`).
  const linkToken = useRouterState({ select: (state) => state.location.search.token })
  // Read once. The router's own copy is gone as soon as the address is cleaned, and this one must outlive it.
  const [token] = useState(linkToken)

  // No dependency array on purpose: it runs after every render and acts only while the address still holds a token. The
  // router stays the same object for the life of the app, so a list naming it would change nothing, and could only
  // leave an equivalent mutant behind for the mutation gate.
  useEffect(() => {
    if (linkToken !== undefined) router.history.replace(CONFIRM_EMAIL_PATH)
  })

  return (
    <AuthLayout title="Confirm email change">
      {token === undefined ? <DeadLink message={LINK_INVALID} /> : <ConfirmPrompt token={token} />}
    </AuthLayout>
  )
}
