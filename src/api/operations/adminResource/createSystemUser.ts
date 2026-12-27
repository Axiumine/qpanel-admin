import { graphql } from '@gql/adminResource'

/** Adds a system user to a server. `CONFLICT` (the name is taken), `BAD_USER_INPUT` and `NOT_FOUND` (the server). */
export const CreateSystemUserDocument = graphql(`
  mutation CreateSystemUser($input: SystemUserInput!) {
    createSystemUser(input: $input) {
      id
    }
  }
`)
