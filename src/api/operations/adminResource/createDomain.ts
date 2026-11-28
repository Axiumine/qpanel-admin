import { graphql } from '@gql/adminResource'

/**
 * Creates a domain. `CONFLICT` when the name is taken, `BAD_USER_INPUT` for a field that is not valid, a registrar or a client that does
 * not exist, or a client that is archived. Answers the id, which the page opens.
 */
export const CreateDomainDocument = graphql(`
  mutation CreateDomain($input: DomainInput!) {
    createDomain(input: $input) {
      id
    }
  }
`)
