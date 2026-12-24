import { graphql } from '@gql/adminResource'

/**
 * The servers of one datacenter that a node of a database instance can run on, by name (the first 100), each with its addresses:
 * the form shows the one a node listens on when none is written for it.
 */
export const NodeServersDocument = graphql(`
  query NodeServers($idDatacenter: ID!) {
    servers(idDatacenter: $idDatacenter, sort: [{ field: NAME }], limit: 100) {
      items {
        id
        name
        privateIpv4
        privateIpv6
        publicIpv4
        publicIpv6
        floatingIps
      }
      total
    }
  }
`)
