import { graphql } from '@gql/adminResource'

/** Renames an application database. `BAD_USER_INPUT` and `CONFLICT` as for a new one, `NOT_FOUND` when it is gone. Answers the id. */
export const UpdateAppDatabaseDocument = graphql(`
  mutation UpdateAppDatabase($id: ID!, $input: AppDatabaseUpdateInput!) {
    updateAppDatabase(id: $id, input: $input) {
      id
    }
  }
`)
