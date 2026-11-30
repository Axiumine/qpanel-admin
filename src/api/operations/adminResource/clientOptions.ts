import { graphql } from '@gql/adminResource'

/**
 * The clients a picker offers: the id and the legal name, by legal name, at most 100 (the service's page limit). The form that gives a
 * domain a holder leaves the archived ones out; the filter of the list keeps them, because their domains are still in it.
 */
export const ClientOptionsDocument = graphql(`
  query ClientOptions($includeArchived: Boolean) {
    clients(limit: 100, sort: [{ field: LEGAL_NAME, direction: ASC }], includeArchived: $includeArchived) {
      total
      items {
        id
        legalName
      }
    }
  }
`)
