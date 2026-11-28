import { graphql } from '@gql/adminResource'

/**
 * Deletes a database instance, its nodes and its management accounts with their passwords, and answers `true`. `CONFLICT` while an
 * application database still uses the instance.
 */
export const DeleteDbInstanceDocument = graphql(`
  mutation DeleteDbInstance($id: ID!) {
    deleteDbInstance(id: $id)
  }
`)
