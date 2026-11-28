import { graphql } from '@gql/logout'

/**
 * Ends every session of the admin, on every device, and clears the refresh cookie of this browser.
 *
 * Unlike `logout` it needs a live access token (it names the admin by the session behind it), so an expired one answers
 * 498 and the auth exchange refreshes and sends it again. As with `logout`, the caller does not branch on the answer: it
 * leaves the session either way (`useSignOut`).
 */
export const LogoutAllDocument = graphql(`
  mutation LogoutAll {
    logoutAll
  }
`)
