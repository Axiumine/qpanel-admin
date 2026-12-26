import { graphql } from '@gql/adminResource'

/**
 * One page of datacenter providers, with how many match in all. `$search` matches the name, the website and the username; `$sort`
 * is as for the registrars. ⚠️ No password is answered: `secretId` is what `revealSecret` takes, `null` when none is stored.
 */
export const DatacenterProvidersDocument = graphql(`
  query DatacenterProviders(
    $search: String
    $filter: DatacenterProviderFilter
    $sort: [DatacenterProviderSort!]
    $limit: Int
    $offset: Int
  ) {
    datacenterProviders(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
      total
      items {
        id
        name
        websiteUrl
        username
        secretId
        logoDataUrl
        createdAt
      }
    }
  }
`)
