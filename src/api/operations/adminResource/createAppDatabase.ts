import { graphql } from '@gql/adminResource'

/**
 * Adds an application database to an instance. The name is checked against the instance's engine: `BAD_USER_INPUT` for one it does not
 * accept, `CONFLICT` when the instance already has it, `NOT_FOUND` when the instance is gone. Answers the id.
 */
export const CreateAppDatabaseDocument = graphql(`
  mutation CreateAppDatabase($input: AppDatabaseInput!) {
    createAppDatabase(input: $input) {
      id
    }
  }
`)
