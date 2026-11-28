import { graphql } from '@gql/adminResource'

/** Deletes a client and its notes. `CONFLICT` when the client still holds domains: archive it instead. Answers `true`. */
export const DeleteClientDocument = graphql(`
  mutation DeleteClient($id: ID!) {
    deleteClient(id: $id)
  }
`)
