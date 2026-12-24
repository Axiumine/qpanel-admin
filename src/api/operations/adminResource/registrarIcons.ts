import { graphql } from '@gql/adminResource'

/**
 * The icons of the registrars, for a list that names a registrar in each row: asked once, instead of an icon of up to 128 KB in every
 * row of that list. At most 100 registrars (the service's page limit); a row of a registrar past them shows its name with no icon.
 */
export const RegistrarIconsDocument = graphql(`
  query RegistrarIcons {
    registrars(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      items {
        id
        iconDataUrl
      }
    }
  }
`)
