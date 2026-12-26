import { graphql } from '@gql/adminResource'

/**
 * The logos and map colours of the datacenter providers, for a page that names a provider beside a datacenter: asked once, instead of a logo of up to
 * 128 KB in every row. At most 100 providers (the service's page limit); a provider past them shows its name with no logo.
 */
export const DatacenterProviderLogosDocument = graphql(`
  query DatacenterProviderLogos {
    datacenterProviders(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      items {
        id
        logoDataUrl
        color
      }
    }
  }
`)
