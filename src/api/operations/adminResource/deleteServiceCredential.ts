import { graphql } from '@gql/adminResource'

/** Deletes a credential with its stored secret. `NOT_FOUND` when it is gone. */
export const DeleteServiceCredentialDocument = graphql(`
  mutation DeleteServiceCredential($id: ID!) {
    deleteServiceCredential(id: $id)
  }
`)
