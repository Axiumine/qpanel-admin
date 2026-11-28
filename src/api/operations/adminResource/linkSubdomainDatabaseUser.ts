import { graphql } from '@gql/adminResource'

/** The subdomain uses the user. Idempotent: linking twice answers `true` as well. `NOT_FOUND` when either is gone. */
export const LinkSubdomainDatabaseUserDocument = graphql(`
  mutation LinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {
    linkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)
  }
`)
