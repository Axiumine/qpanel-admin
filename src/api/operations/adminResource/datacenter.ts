import { graphql } from '@gql/adminResource'

/** One datacenter with every field: what the edit form starts from, and where its page's map was left. `NOT_FOUND` when gone. */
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
      mapView {
        latitude
        longitude
        zoom
      }
      createdAt
      updatedAt
    }
  }
`)
