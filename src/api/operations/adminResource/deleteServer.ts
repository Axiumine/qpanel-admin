import { graphql } from '@gql/adminResource'

/** Deletes a server and answers `true`. `CONFLICT` while a service still runs on it. */
export const DeleteServerDocument = graphql(`
  mutation DeleteServer($id: ID!) {
    deleteServer(id: $id)
  }
`)
