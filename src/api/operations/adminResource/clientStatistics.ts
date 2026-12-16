import { graphql } from '@gql/adminResource'

/**
 * One client's figures. The name the page is headed by is `ClientHeadingDocument`, a request of its own: the service takes one root
 * field per operation (an alias runs a field again, and a request of many would be many runs). `appDatabases` are the databases
 * reached through the links of the client's subdomains.
 */
export const ClientStatisticsDocument = graphql(`
  query ClientStatistics($id: ID!) {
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
