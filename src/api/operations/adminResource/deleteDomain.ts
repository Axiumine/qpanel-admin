import { graphql } from '@gql/adminResource'

/** Deletes a domain and, with it, its subdomains and their services. Answers `true`. */
export const DeleteDomainDocument = graphql(`
  mutation DeleteDomain($id: ID!) {
    deleteDomain(id: $id)
  }
`)
