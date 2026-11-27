import { graphql } from '@gql/publicAuthorization'

/**
 * First-run setup: creates the one admin and signs it in. It needs the one-time setup token the service prints in its
 * log at boot, so whoever reaches the URL first cannot claim the instance.
 *
 * ⚠️ `password` and `setupToken` are variables of a mutation, which urql never caches; `accessToken` in the answer
 * goes to the token store and nowhere else. The caller drops the mutation result as soon as it has moved the token:
 * `useMutation` keeps its `data` in component state, and the token must not outlive the step that needed it there.
 */
export const SetupAdminDocument = graphql(`
  mutation SetupAdmin($email: String!, $password: String!, $setupToken: String!) {
    setupAdmin(email: $email, password: $password, setupToken: $setupToken) {
      accessToken
    }
  }
`)
