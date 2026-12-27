import { graphql } from '@gql/adminResource'

/**
 * One page of datacenters, with how many match in all: the columns of the list and nothing more (the edit form asks for the notes).
 * `$search` matches the name, the provider's name, the region and the GEO Region's name; `$sort` is the columns to sort by, `{ field, direction }` in the order they
 * apply, empty being the service's default (name ascending). Ties are broken by id on the service's side, so a page is the same page
 * when it is asked for again.
 */
export const DatacentersDocument = graphql(`
  query Datacenters($search: String, $filter: DatacenterFilter, $sort: [DatacenterSort!], $limit: Int, $offset: Int) {
    datacenters(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
      total
      items {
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
        createdAt
      }
    }
  }
`)
