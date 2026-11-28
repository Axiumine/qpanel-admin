import { graphql } from '@gql/adminResource'

/**
 * One client's figures, with the name the page is headed by. Both are asked in one request, so a client that is gone is one
 * `NOT_FOUND` for the whole page. `appDatabases` are the databases reached through the links of the client's subdomains.
 */
export const ClientStatisticsDocument = graphql(`
  query ClientStatistics($id: ID!) {
    client(id: $id) {
      id
      legalName
    }
    clientStats(id: $id) {
      domains
      subdomains
      services
      notes
      yearlyCents
      oneOffCents
      nextExpiry {
        domainId
        domainName
        expiresOn
        daysToExpiry
      }
      appDatabases {
        engine
        environment
        databases
        users
      }
    }
  }
`)
