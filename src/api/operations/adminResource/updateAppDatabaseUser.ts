import { graphql } from '@gql/adminResource'

/**
 * Changes an application database user. `password`: absent leaves the stored one alone, `null` removes it, a string replaces it. The
 * answer is the id and nothing else: there is no password to ask for, and the page reads the instance again.
 */
export const UpdateAppDatabaseUserDocument = graphql(`
  mutation UpdateAppDatabaseUser($id: ID!, $input: AppDatabaseUserUpdateInput!) {
    updateAppDatabaseUser(id: $id, input: $input) {
      id
    }
  }
`)
