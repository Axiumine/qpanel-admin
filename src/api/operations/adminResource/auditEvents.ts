import { graphql } from '@gql/adminResource'

/**
 * One page of the audit log, with how many rows match in all. `$sort` is the columns to sort by, `{ field, direction }` in the order
 * they apply; empty is the service's default, newest first. `$filter` narrows it: `actions` (the names of
 * `auditActions`; none is every action), `entityType` and `entityId` (exact), `from` and `to` (UTC days, both included), and the table's
 * column filters `action`, `about`, `ip` and `occurredAt`.
 * `detail` is the facts of the event as the writer stored them: no writer puts a secret, a token or a hash in it.
 */
export const AuditEventsDocument = graphql(`
  query AuditEvents($filter: AuditEventFilter, $sort: [AuditEventSort!], $limit: Int, $offset: Int) {
    auditEvents(filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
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
