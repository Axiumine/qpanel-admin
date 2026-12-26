import { graphql } from '@gql/adminResource'

/** One page of the servers of every datacenter of one provider, sorted by the service. */
export const ProviderServersDocument = graphql(`
  query ProviderServers($idDatacenterProvider: ID!, $sort: [ServerSort!], $limit: Int, $offset: Int) {
    servers(idDatacenterProvider: $idDatacenterProvider, sort: $sort, limit: $limit, offset: $offset) {
      items {
        id
        name
        notes
        idDatacenter
        datacenterName
        createdAt
      }
      total
    }
  }
`)
