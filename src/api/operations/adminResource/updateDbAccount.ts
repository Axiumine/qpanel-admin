import { graphql } from '@gql/adminResource'

/**
 * Changes a management account. `password`: absent leaves the stored one alone, `null` removes it, a string replaces it. The answer
 * is the id and nothing else: there is no password to ask for, and the page reads the instance again.
 */
export const UpdateDbAccountDocument = graphql(`
  mutation UpdateDbAccount($id: ID!, $input: DbAccountUpdateInput!) {
    updateDbAccount(id: $id, input: $input) {
      id
    }
  }
`)
