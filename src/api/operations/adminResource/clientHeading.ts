import { graphql } from '@gql/adminResource'

/**
 * The name a client's statistics page is headed by, and nothing else of the client. A request of its own, beside
 * `ClientStatisticsDocument`: the service takes one root field per operation. A client that is gone answers `NOT_FOUND` to both.
 */
export const ClientHeadingDocument = graphql(`
  query ClientHeading($id: ID!) {
    client(id: $id) {
      id
      legalName
    }
  }
`)
