import { graphql } from '@gql/adminResource'

/**
 * One page of domains, with how many match in all: the columns of the list and nothing more (the page of one domain asks for the
 * rest). `$search` matches the name in its A-label form; `$idClient` and `$idRegistrar` narrow the list; `$expiringWithinDays`
 * (0 to 3650) keeps the domains that expire on or before today plus that many days, the ones that have already expired included.
 *
 * `$sort` is the columns to sort by, `{ field, direction }` in the order they apply; empty is the service's default (name ascending,
 * or soonest expiry first while the expiry filter is on). Ties are broken by id on the service's side, so a page is the same page when
 * it is asked for again.
 */
export const DomainsDocument = graphql(`
  query Domains(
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
        idRegistrar
        registrarName
        idClient
        clientName
        expiresOn
        daysToExpiry
        priceCents
        invoiceFrequency
      }
    }
  }
`)
