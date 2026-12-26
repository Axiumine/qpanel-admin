import { graphql } from '@gql/adminResource'

/**
 * Changes a datacenter provider. A field that is absent stays as it is; `null` clears the website, the username or the password.
 * A password is sent only when it is to change.
 */
export const UpdateDatacenterProviderDocument = graphql(`
  mutation UpdateDatacenterProvider($id: ID!, $input: DatacenterProviderUpdateInput!) {
    updateDatacenterProvider(id: $id, input: $input) {
      id
    }
  }
`)
