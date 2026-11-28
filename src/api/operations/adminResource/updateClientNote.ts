import { graphql } from '@gql/adminResource'

/** Rewrites a note. */
export const UpdateClientNoteDocument = graphql(`
  mutation UpdateClientNote($id: ID!, $body: String!) {
    updateClientNote(id: $id, body: $body) {
      id
    }
  }
`)
