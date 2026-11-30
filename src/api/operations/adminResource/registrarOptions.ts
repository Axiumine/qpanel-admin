import { graphql } from '@gql/adminResource'

/**
 * The registrars a picker offers: the id and the name, by name, at most 100 (the service's page limit). The list's query carries the
 * icons, up to 128 KB a row, which a `<select>` has no use for.
 */
export const RegistrarOptionsDocument = graphql(`
  query RegistrarOptions {
    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
      }
    }
  }
`)
