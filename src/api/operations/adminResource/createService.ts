import { graphql } from '@gql/adminResource'

/**
 * Adds a service to a subdomain. `CONFLICT` when the subdomain already has a service of that name, `BAD_USER_INPUT` for a field that
 * is not valid or a billing group that is partial, `NOT_FOUND` when the subdomain is gone. Answers the id.
 */
export const CreateServiceDocument = graphql(`
  mutation CreateService($input: ServiceInput!) {
    createService(input: $input) {
      id
    }
  }
`)
