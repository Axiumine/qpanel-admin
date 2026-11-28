import { graphql } from '@gql/adminResource'

/** Deletes a subdomain and, with it, its services. Answers `true`. */
export const DeleteSubdomainDocument = graphql(`
  mutation DeleteSubdomain($id: ID!) {
    deleteSubdomain(id: $id)
  }
`)
