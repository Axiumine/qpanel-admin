import { graphql } from '@gql/adminResource'

/** Deletes a registrar. `CONFLICT` when a domain still names it. Answers `true`, which names no type the cache could drop a list on. */
export const DeleteRegistrarDocument = graphql(`
  mutation DeleteRegistrar($id: ID!) {
    deleteRegistrar(id: $id)
  }
`)
