import { graphql } from '@gql/adminResource'

/** One datacenter provider, what the edit form starts from. ⚠️ Never a password: only whether one is stored. */
export const DatacenterProviderDocument = graphql(`
  query DatacenterProvider($id: ID!) {
    datacenterProvider(id: $id) {
      id
      name
      websiteUrl
      username
      hasPassword
      logoDataUrl
      color
    }
  }
`)
