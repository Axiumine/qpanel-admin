import { graphql } from '@gql/adminResource'

/** The hardware an edit form starts with. The list does not carry it: it is asked for one server, when that one is edited. */
export const ServerHardwareDocument = graphql(`
  query ServerHardware($id: ID!) {
    server(id: $id) {
      id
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
      monthlyPriceCents
      renewalMonths
      renewalDate
      isoImage {
        id
        name
      }
    }
  }
`)
