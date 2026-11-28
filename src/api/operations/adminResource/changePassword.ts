import { graphql } from '@gql/adminResource'

/**
 * Changes the admin's password. The service ends every other session of the admin and answers how many, and whether this
 * one ended too (`signedOut`: a session minted before it carried its login family cannot be spared).
 *
 * ⚠️ Both passwords are variables of a mutation, which urql never caches. The form sends this with `toPromise()` and not
 * `useMutation`, and empties its fields after every answer.
 */
export const ChangePasswordDocument = graphql(`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword) {
      endedSessions
      signedOut
    }
  }
`)
