import { graphql } from '@gql/adminResource'

/**
 * Starts an email change: a notice goes to the current address and a confirmation link, valid for 24 hours, to the new one.
 * The address changes only when the link is opened (`/confirm-email`, `confirmEmailChange` on the public service).
 *
 * ⚠️ `currentPassword` is a variable of a mutation, which urql never caches; the form sends this with `toPromise()` and
 * empties the field after every answer.
 */
export const RequestEmailChangeDocument = graphql(`
  mutation RequestEmailChange($newEmail: String!, $currentPassword: String!) {
    requestEmailChange(newEmail: $newEmail, currentPassword: $currentPassword)
  }
`)
