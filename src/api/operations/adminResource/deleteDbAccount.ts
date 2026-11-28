import { graphql } from '@gql/adminResource'

/** Deletes a management account and its stored password, and answers `true`. */
export const DeleteDbAccountDocument = graphql(`
  mutation DeleteDbAccount($id: ID!) {
    deleteDbAccount(id: $id)
  }
`)
