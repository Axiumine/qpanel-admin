import { graphql } from '@gql/adminResource'

/**
 * Creates a management account of an instance. `password` is written and never read: left out, the account has none; a string is
 * stored encrypted. `NOT_FOUND` when the instance is gone, `BAD_USER_INPUT` for a field that is not valid or that the engine does not have.
 */
export const CreateDbAccountDocument = graphql(`
  mutation CreateDbAccount($input: DbAccountInput!) {
    createDbAccount(input: $input) {
      id
    }
  }
`)
