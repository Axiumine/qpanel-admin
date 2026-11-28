import { graphql } from '@gql/adminResource'

/**
 * Who is signed in. The resource service answers from the session data in Redis (no database read), so it is cheap enough to
 * ask once per page load: after a session restore the SPA holds an access token and no email, because `refresh` answers a
 * token and nothing else, and this is how the header learns who the admin is (`src/auth/useIdentity.ts`).
 */
export const MeDocument = graphql(`
  query Me {
    me {
      email
    }
  }
`)
