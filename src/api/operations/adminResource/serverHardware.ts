import { graphql } from '@gql/adminResource'

/**
 * The hardware, the reverse DNS names and the creation time an edit form starts with. A list does not carry them all: they are
 * asked for one server, when that one is edited.
 */
export const ServerHardwareDocument = graphql(`
  query ServerHardware($id: ID!) {
    server(id: $id) {
      id
      createdAt
      publicReverseDns {
        address
        name
      }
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
      gpus {
        idGpu
        name
        quantity
      }
      monthlyPriceCents
      monthlyPriceCurrency
      renewalMonths
      renewalDate
      isoImage {
        id
        name
      }
    }
  }
`)
