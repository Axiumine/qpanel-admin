import { graphql } from '@gql/adminResource'

/** Every datacenter with a GEO Region and the names of its servers, and the centre and zoom the map was left at (`null` at first). */
export const DatacenterMapDocument = graphql(`
  query DatacenterMap {
    datacenterMap {
      view {
        latitude
        longitude
        zoom
      }
      locations {
        id
        name
        idDatacenterProvider
        providerName
        providerColor
        geoRegion {
          name
          latitude
          longitude
        }
        servers
      }
    }
  }
`)
