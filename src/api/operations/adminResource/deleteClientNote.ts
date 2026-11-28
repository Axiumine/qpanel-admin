import { graphql } from '@gql/adminResource'

/** Deletes a note. Answers `true`, which names no type the cache could drop the client on: the page asks again itself. */
export const DeleteClientNoteDocument = graphql(`
  mutation DeleteClientNote($id: ID!) {
    deleteClientNote(id: $id)
  }
`)
