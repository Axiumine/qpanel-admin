import { graphql } from '@gql/adminResource'

/** Deletes a system user and its password. `NOT_FOUND` (it is gone already). */
export const DeleteSystemUserDocument = graphql(`
  mutation DeleteSystemUser($id: ID!) {
    deleteSystemUser(id: $id)
  }
`)
