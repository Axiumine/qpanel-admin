import { graphql } from '@gql/adminResource'

/** Deletes a datacenter provider and its stored password. `CONFLICT` while a datacenter still names it. */
export const DeleteDatacenterProviderDocument = graphql(`
  mutation DeleteDatacenterProvider($id: ID!) {
    deleteDatacenterProvider(id: $id)
  }
`)
