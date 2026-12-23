import { graphql } from '@gql/adminResource'

/**
 * The places OpenStreetMap knows by a text, for a datacenter's GEO Region. `RATE_LIMITED` under a second after the last search,
 * `GEOCODER_UNAVAILABLE` when OpenStreetMap does not answer.
 */
export const GeoRegionSearchDocument = graphql(`
  query GeoRegionSearch($query: String!) {
    geoRegionSearch(query: $query) {
      name
      latitude
      longitude
    }
  }
`)
