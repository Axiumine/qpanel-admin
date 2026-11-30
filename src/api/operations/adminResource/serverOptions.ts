import { graphql } from '@gql/adminResource'

/** The servers a service can run on, by datacenter and name (the first 100), each with its datacenter's name. */
export const ServerOptionsDocument = graphql(`
  query ServerOptions {
    servers(sort: [{ field: DATACENTER_NAME }, { field: NAME }], limit: 100) {
      items {
        id
        name
        datacenterName
      }
      total
    }
  }
`)
