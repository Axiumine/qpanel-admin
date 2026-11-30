import { graphql } from '@gql/adminResource'

/**
 * Adds a subdomain to a domain with all it starts with: services, existing database users to link and new ones (each on a database that
 * exists or on a new one), all or nothing. `CONFLICT` when the label, a service name, a server's host and port, a database name or a
 * username is taken, `BAD_USER_INPUT` for a field that is not valid, `NOT_FOUND` when the domain is gone. Answers the id.
 */
export const CreateSubdomainDocument = graphql(`
  mutation CreateSubdomain($input: SubdomainInput!) {
    createSubdomain(input: $input) {
      id
    }
  }
`)
