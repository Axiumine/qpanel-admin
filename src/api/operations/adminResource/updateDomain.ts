import { graphql } from '@gql/adminResource'

/**
 * Changes a domain. A field that is absent stays as it is and `null` clears the notes; the form sends every field, so what the admin
 * sees in it is what is saved. A domain whose client is archived stays editable as long as the client is not changed.
 */
export const UpdateDomainDocument = graphql(`
  mutation UpdateDomain($id: ID!, $input: DomainUpdateInput!) {
    updateDomain(id: $id, input: $input) {
      id
    }
  }
`)
