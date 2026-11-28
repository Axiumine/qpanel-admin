import type { TypedDocumentNode } from '@urql/core'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_LOGOUT } from '@/api/endpoints'
import { LogoutDocument } from '@/api/operations/logout/logout'
import { LogoutAllDocument } from '@/api/operations/logout/logoutAll'
import { leaveSession } from '@/auth/leaveSession'

/**
 * The two ways out of the app, for the header.
 *
 * ⚠️ **The admin leaves whatever the server says.** The call is made so the service can end the session and clear the
 * cookie, but it is not what decides: a rejected promise, a 500, an unreachable service and a 498 that the refresh could
 * not mend all end the same way, with the token and the session dropped and a full page load to the login page. A logout
 * that could be refused would leave a person who asked to be signed out staring at a signed-in screen.
 *
 * `pending` stays true until the page unloads: the buttons stay off for the moment between the call's answer and the
 * navigation, so a second click cannot send a second request.
 */
export const useSignOut = () => {
  const client = useClient()
  const [pending, setPending] = useState(false)

  const leaveAfter = async (document: TypedDocumentNode<unknown, Record<string, never>>): Promise<void> => {
    setPending(true)

    try {
      await client.mutation(document, {}, CTX_LOGOUT).toPromise()
    } catch {
      // Nothing to do with it: the session is left below whatever happened here.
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
