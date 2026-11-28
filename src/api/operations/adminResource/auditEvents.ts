import { graphql } from '@gql/adminResource'

/**
 * One page of the audit log, newest first, with how many rows match in all. `$filter` narrows it: `actions` (the names of
 * `auditActions`; none is every action), `entityType` and `entityId` (exact), `from` and `to` (UTC days, both included).
 * `detail` is the facts of the event as the writer stored them: no writer puts a secret, a token or a hash in it.
 */
export const AuditEventsDocument = graphql(`
  query AuditEvents($filter: AuditEventFilter, $limit: Int, $offset: Int) {
    auditEvents(filter: $filter, limit: $limit, offset: $offset) {
      total
      items {
        id
        occurredAt
        action
        entityType
        entityId
        ip
        userAgent
        detail
      }
    }
  }
`)
