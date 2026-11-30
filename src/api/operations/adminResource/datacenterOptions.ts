import { graphql } from '@gql/adminResource'

/**
 * The datacenters a picker offers: the id and the name, by name, at most 100 (the service's page limit). A node's form and the
 * instances' filter use it.
 */
export const DatacenterOptionsDocument = graphql(`
  query DatacenterOptions {
    datacenters(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
      }
    }
  }
`)
