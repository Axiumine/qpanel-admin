import { graphql } from '@gql/adminResource'

/** Deletes an application database user, its stored password and its links to subdomains, and answers `true`. */
export const DeleteAppDatabaseUserDocument = graphql(`
  mutation DeleteAppDatabaseUser($id: ID!) {
    deleteAppDatabaseUser(id: $id)
  }
`)
