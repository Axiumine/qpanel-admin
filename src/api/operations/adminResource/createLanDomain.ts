import { graphql } from '@gql/adminResource'

/**
 * Creates a LAN website. `CONFLICT` when a domain or a website has the name, `BAD_USER_INPUT` for a name that is not valid, or a
 * client that does not exist or is archived. Answers the id, which the page opens.
 */
export const CreateLanDomainDocument = graphql(`
  mutation CreateLanDomain($input: LanDomainInput!) {
    createLanDomain(input: $input) {
      id
    }
  }
`)
