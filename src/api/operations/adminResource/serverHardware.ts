import { graphql } from '@gql/adminResource'

/**
 * The hardware and the reverse DNS names an edit form starts with. The list does not carry them: they are asked for one server,
 * when that one is edited.
 */
export const ServerHardwareDocument = graphql(`
  query ServerHardware($id: ID!) {
    server(id: $id) {
      id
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
