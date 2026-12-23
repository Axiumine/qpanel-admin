import { graphql } from '@gql/adminResource'

/** Renames an ISO image or changes its picture. `CONFLICT` and `BAD_USER_INPUT` as on create, `NOT_FOUND` when it is gone. */
export const UpdateIsoImageDocument = graphql(`
  mutation UpdateIsoImage($id: ID!, $input: IsoImageUpdateInput!) {
    updateIsoImage(id: $id, input: $input) {
      id
    }
  }
`)
