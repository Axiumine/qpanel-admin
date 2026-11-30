import { graphql } from '@gql/adminResource'

/** Adds a key to an SSH user. `CONFLICT` (the label is taken), `BAD_USER_INPUT` and `NOT_FOUND` (the user). */
export const CreateSshKeyDocument = graphql(`
  mutation CreateSshKey($idSshUser: ID!, $input: SshKeyInput!) {
    createSshKey(idSshUser: $idSshUser, input: $input) {
      id
    }
  }
`)
