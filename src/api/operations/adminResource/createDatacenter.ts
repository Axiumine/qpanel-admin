import { graphql } from '@gql/adminResource'

/** Creates a datacenter. `CONFLICT` when the name is taken, `BAD_USER_INPUT` for a field that is not valid. */
export const CreateDatacenterDocument = graphql(`
  mutation CreateDatacenter($input: DatacenterInput!) {
    createDatacenter(input: $input) {
      id
    }
  }
`)
