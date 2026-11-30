import { graphql } from '@gql/adminResource'

/** Renames a server or rewrites its notes; it stays in its datacenter. `CONFLICT`, `BAD_USER_INPUT` and `NOT_FOUND` as on create. */
export const UpdateServerDocument = graphql(`
  mutation UpdateServer($id: ID!, $input: ServerUpdateInput!) {
    updateServer(id: $id, input: $input) {
      id
    }
  }
`)
