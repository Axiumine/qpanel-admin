import { graphql } from '@gql/adminResource'

/** The users this server can be reached through: the ones whose own route does not pass it. */
export const SshJumpUsersDocument = graphql(`
  query SshJumpUsers($idServer: ID!) {
    sshJumpUsers(idServer: $idServer) {
      idUser
      username
      serverName
      datacenterName
    }
  }
`)
