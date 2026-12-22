import { graphql } from '@gql/adminResource'

/** Sets the shared identities an SSH user logs in with, the whole list. `BAD_USER_INPUT` and `NOT_FOUND` (the user or an identity). */
export const SetSshUserIdentitiesDocument = graphql(`
  mutation SetSshUserIdentities($idSshUser: ID!, $idIdentities: [ID!]!) {
    setSshUserIdentities(idSshUser: $idSshUser, idIdentities: $idIdentities) {
      id
    }
  }
`)
