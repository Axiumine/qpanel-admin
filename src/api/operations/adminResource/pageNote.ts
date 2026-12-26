import { graphql } from '@gql/adminResource'

/** The note of one page of the panel, `null` when it has none. */
export const PageNoteDocument = graphql(`
  query PageNote($page: String!) {
    pageNote(page: $page) {
      page
      body
    }
  }
`)
