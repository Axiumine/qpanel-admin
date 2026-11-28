import type { AuditEventFilter } from '@gql/adminResource/graphql'

import { blankToNull } from '@/lib/optional'

/** The most an entity type and an entity id are, as the service holds them. */
export const AUDIT_ENTITY_TYPE_MAX = 64
export const AUDIT_ENTITY_ID_MAX = 128

/** What the filter form holds, as typed. `from` and `to` are a date input's text: `YYYY-MM-DD`, or empty. */
export interface AuditDraft {
  readonly actions: readonly string[]
  readonly entityType: string
  readonly entityId: string
  readonly from: string
  readonly to: string
}

/** A form with nothing in it, which filters nothing. */
export const EMPTY_AUDIT_DRAFT: AuditDraft = { actions: [], entityType: '', entityId: '', from: '', to: '' }

/**
 * Whether the first day is after the last, which the service refuses. Both are `YYYY-MM-DD`, so text order is day order, and an
 * empty first day sorts before every day.
 */
export const isReversedRange = ({ from, to }: AuditDraft): boolean => to !== '' && from > to

/** The filter the service is asked with: the texts trimmed, a blank one as `null`, no action as every action. */
export const toAuditFilter = ({ actions, entityType, entityId, from, to }: AuditDraft): AuditEventFilter => ({
  actions: [...actions],
  entityType: blankToNull(entityType.trim()),
  entityId: blankToNull(entityId.trim()),
  from: blankToNull(from),
  to: blankToNull(to)
})
