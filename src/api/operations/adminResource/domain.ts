import { graphql } from '@gql/adminResource'

/**
 * One domain with every field and its tree: its subdomains, each with its services (and the server each runs on) and the application
 * database users it uses (the database and the instance named, never a password). It is the detail page's query and the edit form's,
 * for a public domain and for a LAN website (`kind`).
 */
export const DomainDocument = graphql(`
  query Domain($id: ID!) {
    domain(id: $id) {
      id
      kind
      name
      unicodeName
      idRegistrar
      registrarName
      idClient
      clientName
      expiresOn
      daysToExpiry
      priceCents
      invoiceFrequency
      paymentTermsDays
      autoRenew
      notes
      createdAt
      updatedAt
      subdomains {
        id
        idDomain
        label
        fqdn
        unicodeFqdn
        environment
        notes
        services {
          id
          idSubdomain
          name
          port
          idServer
          server {
            id
            name
            datacenterName
          }
          host
          url
          version
          repositoryUrl
          priceCents
          invoiceFrequency
          paymentTermsDays
          notes
          credentials {
            id
            kind
            label
            url
            username
            secretId
            notes
          }
        }
        databaseUsers {
          id
          idAppDatabase
          databaseName
          idDbInstance
          instanceName
          engine
          username
          authDatabase
          hostPattern
          roles
          unknownRoles
          hasPassword
          secretId
          notes
        }
      }
    }
  }
`)
