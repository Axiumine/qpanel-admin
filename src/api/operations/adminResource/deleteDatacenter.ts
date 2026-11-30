import { graphql } from '@gql/adminResource'

/** Deletes a datacenter and answers `true`. `CONFLICT` while a database instance still has a node in it or it still has a server. */
export const DeleteDatacenterDocument = graphql(`
  mutation DeleteDatacenter($id: ID!) {
    deleteDatacenter(id: $id)
  }
`)
