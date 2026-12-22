import { graphql } from '@gql/adminResource'

/** One page of the SSH keys that many users share, with how many users have each. Never a stored secret: only the ids `revealSecret` takes. */
export const SshIdentitiesDocument = graphql(`
  query SshIdentities($search: String, $limit: Int, $offset: Int) {
    sshIdentities(search: $search, limit: $limit, offset: $offset) {
      total
      items {
        id
        kind
        label
        publicKey
        certificate
        location
        privateKeySecretId
        passphraseSecretId
        pinSecretId
        userCount
      }
    }
  }
`)
