import { graphql } from '@gql/adminResource'

/**
 * Creates a registrar. `icon` is `{ mime, base64 }` or absent: the API takes no multipart upload, and the service checks the bytes
 * against the declared type, so a file the browser mislabelled is refused there too.
 */
export const CreateRegistrarDocument = graphql(`
  mutation CreateRegistrar($input: RegistrarInput!) {
    createRegistrar(input: $input) {
      id
    }
  }
`)
