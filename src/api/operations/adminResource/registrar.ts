import { graphql } from '@gql/adminResource'

/** One registrar, for the edit form. `NOT_FOUND` when it was deleted since the list was drawn. */
export const RegistrarDocument = graphql(`
  query Registrar($id: ID!) {
    registrar(id: $id) {
      id
      name
      websiteUrl
      iconDataUrl
    }
  }
`)
