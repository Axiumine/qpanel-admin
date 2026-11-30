import { graphql } from '@gql/adminResource'

/** Deletes a server's SSH endpoint; its users stay. `CONFLICT` while another server is reached through this one. */
export const DeleteSshEndpointDocument = graphql(`
  mutation DeleteSshEndpoint($idServer: ID!) {
    deleteSshEndpoint(idServer: $idServer)
  }
`)
