import { graphql } from '@gql/adminResource'

/**
 * Changes a registrar. A field that is absent stays as it is; `websiteUrl: null` clears the address and `icon: null` removes the icon,
 * which is how the form says "remove the icon" (an absent `icon` leaves it alone).
 */
export const UpdateRegistrarDocument = graphql(`
  mutation UpdateRegistrar($id: ID!, $input: RegistrarUpdateInput!) {
    updateRegistrar(id: $id, input: $input) {
      id
    }
  }
`)
