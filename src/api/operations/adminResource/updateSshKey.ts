import { graphql } from '@gql/adminResource'

/** Changes a key: a secret left out stays, `null` removes it. Its kind does not change. */
export const UpdateSshKeyDocument = graphql(`
  mutation UpdateSshKey($id: ID!, $input: SshKeyUpdateInput!) {
    updateSshKey(id: $id, input: $input) {
      id
    }
  }
`)
