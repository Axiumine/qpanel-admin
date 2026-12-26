import { graphql } from '@gql/adminResource'

/** Writes the note of a page. A blank body deletes it, and the answer is then `null`. */
export const SavePageNoteDocument = graphql(`
  mutation SavePageNote($page: String!, $body: String!) {
    savePageNote(page: $page, body: $body) {
      page
      body
    }
  }
`)
