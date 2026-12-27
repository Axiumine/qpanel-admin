import { graphql } from '@gql/adminResource'

/** One datacenter provider, what the edit form starts from. ⚠️ Never a password: `secretId` is what `revealSecret` takes. */
export const DatacenterProviderDocument = graphql(`
  query DatacenterProvider($id: ID!) {
    datacenterProvider(id: $id) {
      id
      name
      websiteUrl
      username
      secretId
      logoDataUrl
      color
    }
  }
`)
