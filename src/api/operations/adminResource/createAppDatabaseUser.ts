import { graphql } from '@gql/adminResource'

/**
 * Adds a user to an application database. `password` is written and never read: left out, the user has none; a string is stored
 * encrypted. `NOT_FOUND` when the database is gone, `BAD_USER_INPUT` for a field that is not valid or that the engine does not have,
 * `CONFLICT` when the database already has the username. Answers the id, which a link to a subdomain needs.
 */
export const CreateAppDatabaseUserDocument = graphql(`
  mutation CreateAppDatabaseUser($input: AppDatabaseUserInput!) {
    createAppDatabaseUser(input: $input) {
      id
    }
  }
`)
