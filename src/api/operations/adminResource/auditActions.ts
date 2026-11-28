import { graphql } from '@gql/adminResource'

/** Every action the audit log can be filtered by, sorted: the choices of the page's action filter. */
export const AuditActionsDocument = graphql(`
  query AuditActions {
    auditActions
  }
`)
