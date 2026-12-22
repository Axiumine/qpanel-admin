import { graphql } from '@gql/adminResource'

/** Rewrites a shared identity: every user linked to it sees the change. `CONFLICT` (the label), `BAD_USER_INPUT`, `NOT_FOUND`. */
export const UpdateSshIdentityDocument = graphql(`
  mutation UpdateSshIdentity($id: ID!, $input: SshKeyUpdateInput!) {
    updateSshIdentity(id: $id, input: $input) {
      id
    }
  }
`)
