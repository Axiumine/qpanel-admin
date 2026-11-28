import { graphql } from '@gql/adminResource'

/**
 * Changes a client. A field that is absent stays as it is and `null` clears an optional one; the form sends every field, so what the
 * admin sees in it is what is saved.
 */
export const UpdateClientDocument = graphql(`
  mutation UpdateClient($id: ID!, $input: ClientUpdateInput!) {
    updateClient(id: $id, input: $input) {
      id
    }
  }
`)
