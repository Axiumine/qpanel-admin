import { graphql } from '@gql/adminResource'

/**
 * The GPU models of the settings, by name, for their tab and for the picker of a server: at most 100, the service's page limit.
 */
export const GpusDocument = graphql(`
  query Gpus {
    gpus(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
      }
    }
  }
`)
