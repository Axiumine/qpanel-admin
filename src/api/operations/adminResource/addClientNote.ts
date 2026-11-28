import { graphql } from '@gql/adminResource'

/** Adds a note to a client. The body is trimmed by the service, 1 to 10000 characters. */
export const AddClientNoteDocument = graphql(`
  mutation AddClientNote($idClient: ID!, $body: String!) {
    addClientNote(idClient: $idClient, body: $body) {
      id
    }
  }
`)
