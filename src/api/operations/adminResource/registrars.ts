import { graphql } from '@gql/adminResource'

/**
 * One page of registrars, with how many match in all. The icon rides along as a data URL (`data:<mime>;base64,...`) that an `<img>`
 * renders as it is: at most 128 KB of bytes per row, and a page is at most 100 rows, which is why the list asks for pages of 25.
 *
 * `$sort` is `{ field, direction }`; leave it out and the service sorts by name, ascending. Ties are broken by id on the service's side,
 * so a page is the same page when it is asked for again.
 */
export const RegistrarsDocument = graphql(`
  query Registrars($search: String, $sort: RegistrarSort, $limit: Int, $offset: Int) {
    registrars(search: $search, sort: $sort, limit: $limit, offset: $offset) {
      total
      items {
        id
        name
        websiteUrl
        iconDataUrl
        createdAt
      }
    }
  }
`)
