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
      model
      cpuKind
      cpuModel
      cpuCount
      cpuCores
      cpuThreads
      ramGb
      disks {
        sizeGb
        technology
        model
        nvmeGen
        sataSpeedMbps
      }
      raidGroups {
        kind
        level
        disks {
          sizeGb
          technology
          model
          nvmeGen
          sataSpeedMbps
        }
      }
      networkCards {
        ports
        speedMbps
        model
      }
      gpus {
        idGpu
        name
        quantity
      }
      monthlyPriceCents
      monthlyPriceCurrency
      renewalMonths
      isoImage {
        id
        name
      }
    }
  }
`)
