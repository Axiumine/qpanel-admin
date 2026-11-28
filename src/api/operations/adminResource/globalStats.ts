import { graphql } from '@gql/adminResource'

/**
 * The dashboard's figures: what the agency keeps, counted by the service on every call. Money is whole euro cents. `appDatabases`
 * has a row for each engine and each environment, `environment` null for the databases of instances shared by every environment.
 * `staleCredentials` counts the passwords unchanged for more than 12 months: numbers only, nothing of any password.
 */
export const GlobalStatsDocument = graphql(`
  query GlobalStats {
    globalStats {
      clients {
        active
        archived
      }
      domains
      subdomains
      services
      datacenters
      instances {
        engine
        instances
        nodes
      }
      appDatabases {
        engine
        environment
        databases
        users
      }
      expiry {
        expired
        within30Days
        within60Days
        within90Days
      }
      staleCredentials {
        total
        byPurpose {
          purpose
          count
        }
      }
      revenue {
        yearlyCents
        oneOffCents
        byRegistrar {
          id
          name
          domains
          yearlyCents
          oneOffCents
        }
        topClients {
          id
          legalName
          yearlyCents
          oneOffCents
        }
      }
    }
  }
`)
