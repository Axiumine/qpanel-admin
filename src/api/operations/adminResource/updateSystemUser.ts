import { graphql } from '@gql/adminResource'

/** Changes a system user: a password left out stays, `null` removes it. */
export const UpdateSystemUserDocument = graphql(`
  mutation UpdateSystemUser($id: ID!, $input: SystemUserUpdateInput!) {
    updateSystemUser(id: $id, input: $input) {
      id
    }
  }
`)
