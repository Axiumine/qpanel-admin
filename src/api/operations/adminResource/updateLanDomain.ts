import { graphql } from '@gql/adminResource'

/**
 * Changes a LAN website. A field that is absent stays as it is, and `null` takes the client or the notes away; the form sends every
 * field, so what the admin sees in it is what is saved.
 */
export const UpdateLanDomainDocument = graphql(`
  mutation UpdateLanDomain($id: ID!, $input: LanDomainUpdateInput!) {
    updateLanDomain(id: $id, input: $input) {
      id
    }
  }
`)
