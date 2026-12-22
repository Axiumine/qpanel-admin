import { graphql } from '@gql/adminResource'

/** Deletes a shared identity with its stored secrets. `CONFLICT` while a user is linked to it, `NOT_FOUND`. */
export const DeleteSshIdentityDocument = graphql(`
  mutation DeleteSshIdentity($id: ID!) {
    deleteSshIdentity(id: $id)
  }
`)
