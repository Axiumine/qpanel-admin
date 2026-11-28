import { graphql } from '@gql/adminResource'

/** Removes the link and answers `true`, or `false` when there was none: either way the subdomain no longer uses the user. */
export const UnlinkSubdomainDatabaseUserDocument = graphql(`
  mutation UnlinkSubdomainDatabaseUser($idSubdomain: ID!, $idAppDatabaseUser: ID!) {
    unlinkSubdomainDatabaseUser(idSubdomain: $idSubdomain, idAppDatabaseUser: $idAppDatabaseUser)
  }
`)
