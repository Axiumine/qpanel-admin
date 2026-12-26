import { graphql } from '@gql/adminResource'

/** Deletes a GPU model. `CONFLICT` while a server has it. */
export const DeleteGpuDocument = graphql(`
  mutation DeleteGpu($id: ID!) {
    deleteGpu(id: $id)
  }
`)
