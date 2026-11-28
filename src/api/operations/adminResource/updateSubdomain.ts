import { graphql } from '@gql/adminResource'

/** Rewrites a subdomain. The same codes as the create; `NOT_FOUND` here is the subdomain. Answers the id. */
export const UpdateSubdomainDocument = graphql(`
  mutation UpdateSubdomain($id: ID!, $input: SubdomainUpdateInput!) {
    updateSubdomain(id: $id, input: $input) {
      id
    }
  }
`)
