import { graphql } from '@gql/adminResource'

/** Deletes an application database with its users, their stored passwords and their links to subdomains, and answers `true`. */
export const DeleteAppDatabaseDocument = graphql(`
  mutation DeleteAppDatabase($id: ID!) {
    deleteAppDatabase(id: $id)
  }
`)
