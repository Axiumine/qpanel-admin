import { graphql } from '@gql/adminResource'

/** Creates a client. Only `legalName` is required; every other field is `null` when the form left it blank. */
export const CreateClientDocument = graphql(`
  mutation CreateClient($input: ClientInput!) {
    createClient(input: $input) {
      id
    }
  }
`)
