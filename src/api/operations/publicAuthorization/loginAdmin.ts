import { graphql } from '@gql/publicAuthorization'

/**
 * Signs the admin in: the access token in the answer, the refresh token in a signed httpOnly cookie the browser keeps
 * to itself (which is why there is no field for it).
 *
 * `rememberMe` chooses the session cap the service stamps into the refresh session at login, one day unchecked and
 * thirty checked. The cap is fixed at that moment and enforced on every refresh, so it is a real checkbox on the login
 * form rather than a constant: pinning it here would silently decide how long the admin stays signed in.
 *
 * ⚠️ The same care as `setupAdmin`: `password` is a mutation variable (never cached), and the caller moves
 * `accessToken` to the token store and drops the mutation result.
 */
export const LoginAdminDocument = graphql(`
  mutation LoginAdmin($email: String!, $password: String!, $rememberMe: Boolean!) {
    loginAdmin(email: $email, password: $password, rememberMe: $rememberMe) {
      accessToken
    }
  }
`)
