import { useEffect } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { MeDocument } from '@/api/operations/adminResource/me'
import { setSession, useSession } from '@/auth/session'

/**
 * Learns who is signed in when the session says that someone is and not who: `{ email: null }`, which is what a restore leaves
 * (`refresh` answers an access token and nothing else). It asks `me` once, and the answer fills the session, so the header and
 * every form that needs the address read it from the one place.
 *
 * Never a placeholder while it is unknown, and no retry when it fails: the session stays `{ email: null }` and the header shows no
 * identity, which is the truth. A sign-in sets the email itself, so this asks nothing then; and nothing before a session exists.
 *
 * ⚠️ The answer can arrive after the admin left (a sign-out clears the session, and the page stays until it unloads), and writing an
 * identity into a cleared session would show a signed-out app as signed in. What prevents it is `pause`: the query runs only
 * while the session is `{ email: null }`, so a session that is cleared, or filled by a sign-in, pauses it, and urql drops the
 * answer of a paused query. The tests hold the answer open and do both.
 */
export const useIdentity = (): void => {
  const session = useSession()
  const [{ data }] = useQuery({ query: MeDocument, context: CTX_ADMIN_RESOURCE, pause: session?.email !== null })
  const email = data?.me.email

  useEffect(() => {
    if (email !== undefined) setSession({ email })
  }, [email])
}
