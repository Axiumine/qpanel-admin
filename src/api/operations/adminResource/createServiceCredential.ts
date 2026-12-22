import { graphql } from '@gql/adminResource'

/** Adds a credential to a service. `CONFLICT` (the label is taken), `BAD_USER_INPUT` and `NOT_FOUND` (the service). */
export const CreateServiceCredentialDocument = graphql(`
  mutation CreateServiceCredential($idService: ID!, $input: ServiceCredentialInput!) {
    createServiceCredential(idService: $idService, input: $input) {
      id
    }
  }
`)
