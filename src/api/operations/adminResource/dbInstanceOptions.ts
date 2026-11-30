import { graphql } from '@gql/adminResource'

/**
 * The instances a picker offers: the id, the name and the engine, by name, at most 100 (the service's page limit). The link form of a
 * subdomain's database users uses it.
 */
export const DbInstanceOptionsDocument = graphql(`
  query DbInstanceOptions {
    dbInstances(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
        engine
      }
    }
  }
`)
