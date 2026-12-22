import { graphql } from '@gql/adminResource'

/** Rewrites a credential: a field left out stays. `CONFLICT` (the label), `BAD_USER_INPUT`, `NOT_FOUND`. */
export const UpdateServiceCredentialDocument = graphql(`
  mutation UpdateServiceCredential($id: ID!, $input: ServiceCredentialUpdateInput!) {
    updateServiceCredential(id: $id, input: $input) {
      id
    }
  }
`)
