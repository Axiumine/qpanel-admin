import { graphql } from '@gql/adminResource'

/**
 * One domain with every field. It is the detail page's query and the edit form's.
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
    }
  }
`)
