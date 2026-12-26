import { graphql } from '@gql/adminResource'

/** The datacenter providers a picker offers: the id and the name, by name, at most 100 (the service's page limit). */
export const DatacenterProviderOptionsDocument = graphql(`
  query DatacenterProviderOptions {
    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
      }
    }
  }
`)
