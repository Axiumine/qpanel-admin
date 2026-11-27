import { graphql } from '@gql/publicAuthorization'

/**
 * Whether the one admin account exists yet. Public: the setup form needs the answer before anyone has signed in, and
 * it decides whether the SPA shows that form or the login form.
 */
export const SetupStatusDocument = graphql(`
  query SetupStatus {
    setupStatus {
      adminExists
    }
  }
`)
