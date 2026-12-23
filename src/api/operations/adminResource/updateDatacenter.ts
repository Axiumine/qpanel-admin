import { graphql } from '@gql/adminResource'

/**
 * Changes a datacenter. A field that is absent stays as it is and `null` clears the provider, the region, the GEO Region and the notes: the form
 * sends every field, so a blank one is `null`. `NOT_FOUND`, `BAD_USER_INPUT`, `CONFLICT` (the name is taken).
 */
export const UpdateDatacenterDocument = graphql(`
  mutation UpdateDatacenter($id: ID!, $input: DatacenterUpdateInput!) {
    updateDatacenter(id: $id, input: $input) {
      id
    }
  }
`)
