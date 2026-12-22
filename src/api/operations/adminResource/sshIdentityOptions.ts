import { graphql } from '@gql/adminResource'

/** The shared identities an SSH user can be linked to (the first 100), by label. */
export const SshIdentityOptionsDocument = graphql(`
  query SshIdentityOptions {
    sshIdentities(limit: 100) {
      total
      items {
        id
        label
      }
    }
  }
`)
