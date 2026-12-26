import { graphql } from '@gql/adminResource'

/** One datacenter with every field: what the edit form starts from. `NOT_FOUND` when it is gone. */
export const DatacenterDocument = graphql(`
  query Datacenter($id: ID!) {
    datacenter(id: $id) {
      id
      name
      idDatacenterProvider
      providerName
      region
      geoRegion {
        name
        latitude
        longitude
      }
      notes
      createdAt
      updatedAt
    }
  }
`)
