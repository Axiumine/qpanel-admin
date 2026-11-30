import { graphql } from '@gql/adminResource'

/** Deletes a key with its secrets. */
export const DeleteSshKeyDocument = graphql(`
  mutation DeleteSshKey($id: ID!) {
    deleteSshKey(id: $id)
  }
`)
