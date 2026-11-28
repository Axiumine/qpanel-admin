import { graphql } from '@gql/publicAuthorization'

/**
 * Confirms a pending email change with the token of the link mailed to the new address. The service makes the new
 * address the admin's, ends every session and answers `true`; every refusal (an unknown, used, expired or empty token)
 * is one 400 with one sentence, and the rate limit is a 429.
 *
 * ⚠️ `token` is a variable of a mutation, which urql never caches, and it is a credential for as long as the link
 * lives: the caller reads it from the address, drops it from the address bar, and logs, stores and puts it nowhere.
 */
export const ConfirmEmailChangeDocument = graphql(`
  mutation ConfirmEmailChange($token: String!) {
    confirmEmailChange(token: $token)
  }
`)
