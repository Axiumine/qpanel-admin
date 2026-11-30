import { graphql } from '@gql/adminResource'

/** Writes a server's SSH endpoint whole, new or over the one there is. `BAD_USER_INPUT` and `NOT_FOUND` (the server). */
export const SetSshEndpointDocument = graphql(`
  mutation SetSshEndpoint($idServer: ID!, $input: SshEndpointInput!) {
    setSshEndpoint(idServer: $idServer, input: $input) {
      idServer
    }
  }
`)
