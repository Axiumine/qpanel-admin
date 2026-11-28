import { graphql } from '@gql/adminResource'

/** Deletes a service. Answers `true`. */
export const DeleteServiceDocument = graphql(`
  mutation DeleteService($id: ID!) {
    deleteService(id: $id)
  }
`)
