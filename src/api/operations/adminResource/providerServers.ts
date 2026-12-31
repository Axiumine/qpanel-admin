import { graphql } from '@gql/adminResource'

/** One page of the servers of every datacenter of one provider, sorted and filtered by the service. */
export const ProviderServersDocument = graphql(`
  query ProviderServers($idDatacenterProvider: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {
    servers(idDatacenterProvider: $idDatacenterProvider, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
      items {
        id
        name
        notes
        idDatacenter
        datacenterName
        publicIpv4
        publicIpv6
        privateIpv4
        privateIpv6
        floatingIps
        cpuCount
        ramGb
        disks {
          sizeGb
          technology
        }
        raidGroups {
          kind
          level
          disks {
            sizeGb
            technology
          }
        }
        isoImage {
          id
          name
          imageDataUrl
        }
        createdAt
      }
      total
    }
  }
`)
