import type { AuditEventFilter } from '@gql/adminResource/graphql'
import { useState } from 'react'

import type { AuditDraft } from '@/audit/filter'
import { AUDIT_ENTITY_ID_MAX, AUDIT_ENTITY_TYPE_MAX, EMPTY_AUDIT_DRAFT, isReversedRange, toAuditFilter } from '@/audit/filter'
import { AUDIT_RANGE_REVERSED } from '@/audit/messages'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconFilter, IconFilterOff } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'

interface AuditFilterFormProps {
  /** Every action the log can be filtered by. Empty while the service has not said. */
  actions: readonly string[]
  /** Called with the filter to show, when the form is sent or cleared. */
  onApply: (filter: AuditEventFilter) => void
}

/**
 * The filters of the audit log: any number of actions, the entity the rows are about, and a range of UTC days. Like a search, nothing
 * is asked until the form is sent: "Apply filters" shows what is chosen and "Clear filters" empties it and shows everything again.
 */
export const AuditFilterForm = ({ actions, onApply }: AuditFilterFormProps) => {
  const [draft, setDraft] = useState(EMPTY_AUDIT_DRAFT)
  const [problem, setProblem] = useState<string | null>(null)

  const change = (changes: Partial<AuditDraft>) => {
    setDraft({ ...draft, ...changes })
  }

  const apply = (next: AuditDraft) => {
    setProblem(null)
    onApply(toAuditFilter(next))
  }

  return (
    <form
      aria-label="Filter the audit log"
      className="flex flex-col gap-3 rounded-box border border-line bg-surface p-4"
      onSubmit={(event) => {
        event.preventDefault()

        if (isReversedRange(draft)) {
          setProblem(AUDIT_RANGE_REVERSED)
          return
        }

        apply(draft)
      }}
    >
      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="mb-2 text-sm font-medium">Actions</legend>
        {actions.map((action) => (
          <CheckboxField
            key={action}
            label={action}
            checked={draft.actions.includes(action)}
            onChange={(event) => {
              change({
                actions: event.target.checked ? [...draft.actions, action] : draft.actions.filter((other) => other !== action)
              })
            }}
          />
        ))}
      </fieldset>
      <div className="flex flex-wrap items-end gap-4">
        <TextField
          label="Entity type"
          autoComplete="off"
          maxLength={AUDIT_ENTITY_TYPE_MAX}
          value={draft.entityType}
          onChange={(event) => {
            change({ entityType: event.target.value })
          }}
        />
        <TextField
          label="Entity id"
          autoComplete="off"
          maxLength={AUDIT_ENTITY_ID_MAX}
          value={draft.entityId}
          onChange={(event) => {
            change({ entityId: event.target.value })
          }}
        />
        <TextField
          label="From (UTC)"
          type="date"
          value={draft.from}
          onChange={(event) => {
            change({ from: event.target.value })
          }}
        />
        <TextField
          label="To (UTC)"
          type="date"
          value={draft.to}
          onChange={(event) => {
            change({ to: event.target.value })
          }}
        />
      </div>
      {problem === null ? null : <FormError message={problem} />}
      <div className="flex gap-2">
        <IconButton type="submit" variant="primary" label="Apply filters">
          <IconFilter />
        </IconButton>
        <IconButton
          label="Clear filters"
          onClick={() => {
            setDraft(EMPTY_AUDIT_DRAFT)
            apply(EMPTY_AUDIT_DRAFT)
          }}
        >
          <IconFilterOff />
        </IconButton>
      </div>
    </form>
  )
}
