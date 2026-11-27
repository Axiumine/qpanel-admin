import { graphql } from '@gql/logout'

/**
 * Ends the current session and clears the refresh cookie.
 *
 * Always answers `true`, whatever it managed to delete: a logout that fails on the server still has to log the admin
 * out of this browser, so the caller does not branch on the result. It clears the token and the session regardless
 * (`leaveSession`).
 */
export const LogoutDocument = graphql(`
  mutation Logout {
    logout
  }
`)
