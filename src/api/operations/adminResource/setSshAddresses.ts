import { graphql } from '@gql/adminResource'

/** Replaces the other addresses of a server, in order. `CONFLICT` (a label twice), `BAD_USER_INPUT` and `NOT_FOUND` (the server). */
export const SetSshAddressesDocument = graphql(`
  mutation SetSshAddresses($idServer: ID!, $addresses: [SshAddressInput!]!) {
    setSshAddresses(idServer: $idServer, addresses: $addresses) {
      id
    }
  }
`)
