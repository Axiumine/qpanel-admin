import { graphql } from '@gql/adminResource'

/** Adds a public host key to a server. `CONFLICT` (the key is already there), `BAD_USER_INPUT` and `NOT_FOUND` (the server). */
export const AddSshHostKeyDocument = graphql(`
  mutation AddSshHostKey($idServer: ID!, $publicKey: String!) {
    addSshHostKey(idServer: $idServer, publicKey: $publicKey) {
      id
    }
  }
`)
