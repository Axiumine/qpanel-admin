import { graphql } from '@gql/adminResource'

/** The ISO images of the settings, by name, with their pictures: at most 100, the service's page limit. */
export const IsoImagesDocument = graphql(`
  query IsoImages {
    isoImages(limit: 100, sort: [{ field: NAME, direction: ASC }]) {
      total
      items {
        id
        name
        imageDataUrl
      }
    }
  }
`)
