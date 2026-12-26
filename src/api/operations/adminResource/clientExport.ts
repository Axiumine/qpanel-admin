import { graphql } from '@gql/adminResource'

/**
 * A page of the clients as the CSV export reads them: the list's own filter and sort, and every field of a client. No notes, no
 * domains and nothing secret (the service has no secret on a client).
 */
export const ClientExportDocument = graphql(`
  query ClientExport(
    $search: String
    $filter: ClientFilter
    $sort: [ClientSort!]
    $limit: Int
    $offset: Int
    $includeArchived: Boolean
  ) {
    clients(search: $search, filter: $filter, sort: $sort, limit: $limit, offset: $offset, includeArchived: $includeArchived) {
      total
      items {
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
      }
    }
  }
`)
