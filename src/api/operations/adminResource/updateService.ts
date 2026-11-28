import { graphql } from '@gql/adminResource'

/** Rewrites a service. The same codes as the create; `NOT_FOUND` here is the service. Answers the id. */
export const UpdateServiceDocument = graphql(`
  mutation UpdateService($id: ID!, $input: ServiceUpdateInput!) {
    updateService(id: $id, input: $input) {
      id
    }
  }
`)
