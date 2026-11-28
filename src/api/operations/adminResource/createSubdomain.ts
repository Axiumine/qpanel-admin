import { graphql } from '@gql/adminResource'

/**
 * Adds a subdomain to a domain. `CONFLICT` when the domain already has that label, `BAD_USER_INPUT` for a label that is not valid,
 * `NOT_FOUND` when the domain is gone. Answers the id.
 */
export const CreateSubdomainDocument = graphql(`
  mutation CreateSubdomain($input: SubdomainInput!) {
    createSubdomain(input: $input) {
      id
    }
  }
`)
