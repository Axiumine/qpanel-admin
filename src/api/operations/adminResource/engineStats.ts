import { graphql } from '@gql/adminResource'

/** One engine's figures: its instances, their nodes, versions, accounts, application databases, and the clients that use them. */
export const EngineStatsDocument = graphql(`
  query EngineStats($engine: DbEngine!) {
    engineStats(engine: $engine) {
      instances
      nodes
      datacenters
      accounts
      clients
      versions {
        version
        instances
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
