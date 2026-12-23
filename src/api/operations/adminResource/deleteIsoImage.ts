import { graphql } from '@gql/adminResource'

/** Deletes an ISO image. `CONFLICT` while a server names it. */
export const DeleteIsoImageDocument = graphql(`
  mutation DeleteIsoImage($id: ID!) {
    deleteIsoImage(id: $id)
  }
`)
