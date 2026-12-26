import { graphql } from '@gql/adminResource'

/**
 * One page of clients, with how many match in all: the columns of the list and nothing more (a client has 23 fields, and the page
 * that shows them all asks for one client). Archived clients are left out unless `$includeArchived` is true. `$filter` is the column
 * filters of the table.
 *
 * `$sort` is the columns to sort by, `{ field, direction }` in the order they apply; empty is the service's default, legal name
 * ascending. Ties are broken by id on the service's side, so a page is the same page when it is asked for again.
 */
export const ClientsDocument = graphql(`
  query Clients(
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
        city
        email
        archivedAt
        createdAt
      }
    }
  }
`)
