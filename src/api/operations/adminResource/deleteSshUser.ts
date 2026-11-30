import { graphql } from '@gql/adminResource'

/** Deletes an SSH user with their keys and secrets. `CONFLICT` while another server is reached through this user. */
export const DeleteSshUserDocument = graphql(`
  mutation DeleteSshUser($id: ID!) {
    deleteSshUser(id: $id)
  }
`)
