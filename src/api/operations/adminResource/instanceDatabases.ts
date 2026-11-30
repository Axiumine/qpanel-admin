import { graphql } from '@gql/adminResource'

/**
 * The application databases of one instance, each with its users: what the link form of a subdomain's database users offers, and the
 * engine that decides what a new user has (with the topology, what a new database may be called). No password and no secret id: a user
 * is chosen by its name.
 */
export const InstanceDatabasesDocument = graphql(`
  query InstanceDatabases($id: ID!) {
    dbInstance(id: $id) {
      id
      name
      engine
      topology
      appDatabases {
        id
        name
        users {
          id
          username
        }
      }
    }
  }
`)
