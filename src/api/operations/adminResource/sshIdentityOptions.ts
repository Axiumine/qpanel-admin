import { graphql } from '@gql/adminResource'

/** The shared identities an SSH user can be linked to, by label: the first 100 of those that match `search`. */
export const SshIdentityOptionsDocument = graphql(`
  query SshIdentityOptions($search: String) {
    sshIdentities(search: $search, limit: 100) {
      total
      items {
        id
        label
      }
    }
  }
`)
