import { graphql } from '@gql/adminResource'

/** Changes an SSH user: a secret left out stays, `null` removes it. */
export const UpdateSshUserDocument = graphql(`
  mutation UpdateSshUser($id: ID!, $input: SshUserUpdateInput!) {
    updateSshUser(id: $id, input: $input) {
      id
    }
  }
`)
