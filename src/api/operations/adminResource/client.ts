import { graphql } from '@gql/adminResource'

/**
 * One client, archived or not, with every field, its notes (newest first) and the domains and LAN websites it holds (by name). It is the detail page's query and the edit form's:
 * `src/clients/fields.ts` lists the fields a page shows, and a test keeps that list and this selection in step.
 */
export const ClientDocument = graphql(`
  query Client($id: ID!) {
    client(id: $id) {
      id
      legalName
      tradingName
      vatNumber
      taxCode
      addressLine
      postalCode
      city
      province
      countryCode
      email
      phone
      pec
      sdiCode
      billingEmail
      billingAddressLine
      billingPostalCode
      billingCity
      billingProvince
      billingCountryCode
      iban
      contactName
      contactPhone
      contactEmail
      archivedAt
      createdAt
      updatedAt
      notes {
        id
        body
        createdAt
        updatedAt
      }
      domains {
        id
        kind
        name
        unicodeName
        expiresOn
        daysToExpiry
      }
    }
  }
`)
