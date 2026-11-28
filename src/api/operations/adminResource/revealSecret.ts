import { graphql } from '@gql/adminResource'

/**
 * The plaintext of a stored secret (the `secretId` of a management account): the one place a password is ever answered, and a
 * mutation so that nothing caches it. ⚠️ The caller sends it with `client.mutation(...).toPromise()` and keeps the answer in component
 * state only: never `useMutation` (its result would sit in a hook), never a query, never a log, an error, a URL or a test name.
 * `RATE_LIMITED` after 30 a minute, `NOT_FOUND` when the secret is gone.
 */
export const RevealSecretDocument = graphql(`
  mutation RevealSecret($id: ID!) {
    revealSecret(id: $id)
  }
`)
