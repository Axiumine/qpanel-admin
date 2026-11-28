import { graphql } from '@gql/adminResource'

/** Archives a client: it keeps its domains and its notes, and is left out of the list unless "Show archived" is on. */
export const ArchiveClientDocument = graphql(`
  mutation ArchiveClient($id: ID!) {
    archiveClient(id: $id) {
      id
      archivedAt
    }
  }
`)
