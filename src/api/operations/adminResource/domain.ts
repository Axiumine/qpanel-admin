import { graphql } from '@gql/adminResource'

/**
 * One domain with every field and its tree: its subdomains, each with its services. It is the detail page's query and the edit form's.
 */
export const DomainDocument = graphql(`
  query Domain($id: ID!) {
    domain(id: $id) {
      id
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
          priceCents
          invoiceFrequency
          paymentTermsDays
          notes
        }
      }
    }
  }
`)
