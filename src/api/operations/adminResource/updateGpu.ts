import { graphql } from '@gql/adminResource'

/** Renames a GPU model. `CONFLICT` and `BAD_USER_INPUT` as on create, `NOT_FOUND` when it is gone. */
export const UpdateGpuDocument = graphql(`
  mutation UpdateGpu($id: ID!, $input: GpuInput!) {
    updateGpu(id: $id, input: $input) {
      id
    }
  }
`)
