import { graphql } from '@gql/adminResource'

/**
 * Adds a server to a datacenter. `CONFLICT` when the datacenter already has one of that name, `BAD_USER_INPUT` for a field that is not
 * valid, `NOT_FOUND` when the datacenter is gone.
 */
export const CreateServerDocument = graphql(`
  mutation CreateServer($input: ServerInput!) {
    createServer(input: $input) {
      id
    }
  }
`)
