import { graphql } from '@gql/adminResource'

/**
 * Has the service send a server's stored knock sequence, to open its SSH port or to close it, to the stored address: nothing of where
 * the packets go is the caller's to say. `true` when they were sent, which says nothing of the port. `BAD_USER_INPUT` for a server
 * with no such sequence or one reached through another host, `NOT_FOUND` when it is gone, `RATE_LIMITED` after too many.
 */
export const KnockServerDocument = graphql(`
  mutation KnockServer($idServer: ID!, $sequence: KnockSequenceKind!) {
    knockServer(idServer: $idServer, sequence: $sequence)
  }
`)
