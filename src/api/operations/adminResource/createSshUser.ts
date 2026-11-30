import { graphql } from '@gql/adminResource'

/** Adds an SSH user to a server. `CONFLICT` (the name is taken), `BAD_USER_INPUT` and `NOT_FOUND` (the server). */
export const CreateSshUserDocument = graphql(`
  mutation CreateSshUser($input: SshUserInput!) {
    createSshUser(input: $input) {
      id
    }
  }
`)
