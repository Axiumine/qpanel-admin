import { graphql } from '@gql/adminResource'

/**
 * Creates a database instance with its nodes. `CONFLICT` when the name is taken, `BAD_USER_INPUT` for a field that is not valid, a
 * topology the engine does not have, or a node whose datacenter does not exist. Answers the id, which the page opens.
 */
export const CreateDbInstanceDocument = graphql(`
  mutation CreateDbInstance($input: DbInstanceInput!) {
    createDbInstance(input: $input) {
      id
    }
  }
`)
