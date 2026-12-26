import { graphql } from '@gql/adminResource'

/** Adds a GPU model. `CONFLICT` for a name already taken, `BAD_USER_INPUT` for a name that is refused. */
export const CreateGpuDocument = graphql(`
  mutation CreateGpu($input: GpuInput!) {
    createGpu(input: $input) {
      id
    }
  }
`)
