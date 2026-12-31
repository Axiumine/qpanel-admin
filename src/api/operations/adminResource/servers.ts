import { graphql } from '@gql/adminResource'

/** One page of the servers of one datacenter, sorted by the service. `BAD_USER_INPUT` for a page or a sort it does not take. */
export const ServersDocument = graphql(`
  query Servers($idDatacenter: ID!, $filter: ServerFilter, $sort: [ServerSort!], $limit: Int, $offset: Int) {
    servers(idDatacenter: $idDatacenter, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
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
