import { graphql } from '@gql/adminResource'

/**
 * Changes a database instance (never its engine). The form sends every field, so a blank one is `null`, which clears it, and `nodes`
 * replaces the whole list. `NOT_FOUND`, `BAD_USER_INPUT`, `CONFLICT` (the name is taken).
 */
export const UpdateDbInstanceDocument = graphql(`
  mutation UpdateDbInstance($id: ID!, $input: DbInstanceUpdateInput!) {
    updateDbInstance(id: $id, input: $input) {
      id
    }
  }
`)
