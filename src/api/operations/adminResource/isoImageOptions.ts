import { graphql } from '@gql/adminResource'

/**
 * The ISO images a picker offers: the id and the name, by name, at most 100 (the service's page limit), without the pictures,
 * which a `<select>` has no use for.
 */
export const IsoImageOptionsDocument = graphql(`
  query IsoImageOptions {
    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
      }
    }
  }
`)
