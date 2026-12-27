import { graphql } from '@gql/adminResource'

/**
 * One database instance with every field, its nodes, its management accounts and its application databases with their users: the
 * detail page's query and the edit form's. The accounts and the users carry `hasPassword` and `secretId` and never a password: the one
 * place a stored password is ever answered is `revealSecret`.
 */
export const DbInstanceDocument = graphql(`
  query DbInstance($id: ID!) {
    dbInstance(id: $id) {
      id
      engine
      name
      version
      topology
      replicaSetName
      environments
      tls
      srvHost
      params
      notes
      createdAt
      updatedAt
      nodes {
        id
        idDatacenter
        datacenterName
        idServer
        serverName
        addresses {
          host
          port
          customHost
          customPort
        }
        nodeRole
      }
      accounts {
        id
        idDbInstance
        username
        authDatabase
        hostPattern
        roles
        hasPassword
        secretId
        knownRoles
        unknownRoles
        notes
        createdAt
        updatedAt
      }
      appDatabases {
        id
        idDbInstance
        name
        subdomains {
          id
          idDomain
          fqdn
          unicodeFqdn
        }
        users {
          id
          idAppDatabase
          username
          authDatabase
          hostPattern
          roles
          hasPassword
          secretId
          knownRoles
          unknownRoles
          notes
        }
      }
    }
  }
`)
