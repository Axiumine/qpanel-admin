import { graphql } from '@gql/adminResource'

/**
 * Types the password again so that `revealSecret` works for the next ten minutes (the service answers `PASSWORD_REQUIRED` when it
 * has not been typed lately). ⚠️ The password is a variable of a mutation, which urql never caches: the dialog sends it with
 * `client.mutation(...).toPromise()` and not `useMutation`, and empties its field after every answer.
 */
export const ConfirmPasswordDocument = graphql(`
  mutation ConfirmPassword($password: String!) {
    confirmPassword(password: $password)
  }
`)
