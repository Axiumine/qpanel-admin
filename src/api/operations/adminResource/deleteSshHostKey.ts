import { graphql } from '@gql/adminResource'

/** Deletes a host key. `NOT_FOUND` when it is gone. */
export const DeleteSshHostKeyDocument = graphql(`
  mutation DeleteSshHostKey($id: ID!) {
    deleteSshHostKey(id: $id)
  }
`)
