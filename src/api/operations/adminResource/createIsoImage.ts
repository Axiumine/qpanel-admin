import { graphql } from '@gql/adminResource'

/** Adds an ISO image. `CONFLICT` for a name already taken, `BAD_USER_INPUT` for a field or a picture that is refused. */
export const CreateIsoImageDocument = graphql(`
  mutation CreateIsoImage($input: IsoImageInput!) {
    createIsoImage(input: $input) {
      id
    }
  }
`)
