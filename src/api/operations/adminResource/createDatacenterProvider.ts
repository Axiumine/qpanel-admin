import { graphql } from '@gql/adminResource'

/** Creates a datacenter provider. `CONFLICT` when the name is taken, `BAD_USER_INPUT` for a field that is not valid. */
export const CreateDatacenterProviderDocument = graphql(`
  mutation CreateDatacenterProvider($input: DatacenterProviderInput!) {
    createDatacenterProvider(input: $input) {
      id
    }
  }
`)
