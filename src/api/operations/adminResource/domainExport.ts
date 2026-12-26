import { graphql } from '@gql/adminResource'

/** A page of the domains as the CSV export reads them: the list's own filters and sort, and every field of a domain but its tree. */
export const DomainExportDocument = graphql(`
  query DomainExport(
    $search: String
    $filter: DomainFilter
    $sort: [DomainSort!]
    $limit: Int
    $offset: Int
    $idClient: ID
    $idRegistrar: ID
    $expiringWithinDays: Int
  ) {
    domains(
      search: $search
      filter: $filter
      sort: $sort
      limit: $limit
      offset: $offset
      idClient: $idClient
      idRegistrar: $idRegistrar
      expiringWithinDays: $expiringWithinDays
    ) {
      total
      items {
        id
        name
        unicodeName
        registrarName
        clientName
        expiresOn
        priceCents
        invoiceFrequency
        paymentTermsDays
        autoRenew
        notes
      }
    }
  }
`)
