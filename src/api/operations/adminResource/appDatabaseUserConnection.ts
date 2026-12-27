import { graphql } from '@gql/adminResource'

/**
 * What a connection panel needs of an application database user: who connects, the database, the instance with its nodes in order and
 * their roles, and the id of the stored password. Never the password: `revealSecret` is the only plaintext.
 */
export const AppDatabaseUserConnectionDocument = graphql(`
  query AppDatabaseUserConnection($id: ID!) {
    appDatabaseUser(id: $id) {
      id
      username
      authDatabase
      hostPattern
      roles
      secretId
      appDatabase {
        name
        instance {
          engine
          topology
          replicaSetName
          tls
          srvHost
          params
          nodes {
            host
            port
            position
            nodeRole
          }
        }
      }
    }
  }
`)
