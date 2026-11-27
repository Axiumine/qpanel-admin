import { graphql } from '@gql/adminResource'

/**
 * How long the access token of this request still lives, read from Redis by the resource service (no database read).
 *
 * The one operation the resource service has today, and the cheapest authenticated round trip there is: it is what
 * the client tests send, and what a later piece of work schedules the refresh from.
 */
export const SessionDocument = graphql(`
  query Session {
    session {
      expiresAt
    }
  }
`)
