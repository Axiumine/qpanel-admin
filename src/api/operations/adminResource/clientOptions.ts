import { graphql } from '@gql/adminResource'

/**
 * The clients a picker offers: the id and the legal name, by legal name, at most 100 (the service's page limit). The form that gives a
 * domain a holder leaves the archived ones out; the filter of the list keeps them, because their domains are still in it.
 * `$search` is what a picker's typing narrows them by (the list's own search).
 */
export const ClientOptionsDocument = graphql(`
  query ClientOptions($includeArchived: Boolean, $search: String) {
    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived, search: $search) {
      total
      items {
        id
        legalName
      }
    }
  }
`)
