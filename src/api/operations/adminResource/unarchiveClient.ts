import { graphql } from '@gql/adminResource'

/** Brings an archived client back into the list. */
export const UnarchiveClientDocument = graphql(`
  mutation UnarchiveClient($id: ID!) {
    unarchiveClient(id: $id) {
      id
      archivedAt
    }
  }
`)
