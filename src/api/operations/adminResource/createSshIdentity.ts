import { graphql } from '@gql/adminResource'

/** Adds a shared identity. `CONFLICT` (the label is taken) and `BAD_USER_INPUT`. */
export const CreateSshIdentityDocument = graphql(`
  mutation CreateSshIdentity($input: SshKeyInput!) {
    createSshIdentity(input: $input) {
      id
    }
  }
`)
