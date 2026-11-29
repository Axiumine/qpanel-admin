import type { TypedDocumentNode } from '@urql/core'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_LOGOUT } from '@/api/endpoints'
import { LogoutDocument } from '@/api/operations/logout/logout'
import { LogoutAllDocument } from '@/api/operations/logout/logoutAll'
import { leaveSession, setSignOutUnconfirmed } from '@/auth/leaveSession'

/** Whether the service answered the sign-out with `true`, the one field of either mutation. Nothing else confirms it. */
const confirms = (data: object | undefined): boolean => Object.values({ ...data }).includes(true)

/**
 * The two ways out of the app, for the header.
 *
 * ⚠️ **The admin leaves whatever the server says.** The call is made so the service can end the session and clear the
 * cookie, but it is not what decides: a rejected promise, a 500, an unreachable service and a 498 that the refresh could
 * not mend all end the same way, with the token and the session dropped and a full page load to the login page. A logout
 * that could be refused would leave a person who asked to be signed out staring at a signed-in screen.
 *
 * ⚠️ **But a failure does not look like success.** Only a `true` answer confirms that the service ended the session (or
 * all of them). Without it the login page says that it did not (`setSignOutUnconfirmed`): the session may still be open,
 * and an admin who suspects a stolen one has to know.
 *
 * `pending` stays true until the page unloads: the buttons stay off for the moment between the call's answer and the
 * navigation, so a second click cannot send a second request.
 */
export const useSignOut = () => {
  const client = useClient()
  const [pending, setPending] = useState(false)

  const leaveAfter = async (document: TypedDocumentNode<object, Record<string, never>>): Promise<void> => {
    setPending(true)
    setSignOutUnconfirmed(true)

    try {
      const result = await client.mutation(document, {}, CTX_LOGOUT).toPromise()
      if (confirms(result.data)) setSignOutUnconfirmed(false)
    } catch {
      // Nothing to do with it: the session is left below, unconfirmed.
    }

    leaveSession()
  }

  return {
    pending,
    /** Ends this session only: the admin's other devices stay signed in. */
    signOut: () => leaveAfter(LogoutDocument),
    /** Ends every session of the admin, this one included. */
    signOutEverywhere: () => leaveAfter(LogoutAllDocument)
  }
}
