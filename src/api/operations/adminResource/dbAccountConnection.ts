import { graphql } from '@gql/adminResource'

/**
 * What a connection panel needs of a management account: who connects (`username`, `authDatabase`, `hostPattern`, `roles`), the instance
 * with its nodes in order and their roles, and the id of the stored password. Never the password: `revealSecret` is the only plaintext.
 */
export const DbAccountConnectionDocument = graphql(`
  query DbAccountConnection($id: ID!) {
    dbAccount(id: $id) {
      id
      username
      authDatabase
      hostPattern
      roles
      secretId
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
`)
