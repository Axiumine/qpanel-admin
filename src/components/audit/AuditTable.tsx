import type { AuditEventSortField, AuditEventsQuery } from '@gql/adminResource/graphql'
import { useState } from 'react'

import { AUDIT_COLUMN_FILTERS } from '@/audit/filter'
import { FilterRow } from '@/components/ui/FilterRow'
import { IconButton } from '@/components/ui/IconButton'
import { IconChevronDown, IconChevronUp } from '@/components/ui/icons'
import { OneLine } from '@/components/ui/OneLine'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { EMPTY_CELL, momentOf } from '@/lib/format'
import type { FilterValue, FilterValues } from '@/lists/filters'
import type { SortOrder } from '@/lists/sorting'

type AuditEvent = AuditEventsQuery['auditEvents']['items'][number]

// A narrow table draws smaller and closer, so that every column stays in sight; the box around the table is its measure.
const CELL_CLASS = 'px-2 py-2 @3xl:px-3'

/** What the row is about: the type of the entity, with its id when it has one. */
const aboutOf = ({ entityType, entityId }: AuditEvent): string => {
  if (entityType === null) return EMPTY_CELL

  return entityId === null ? entityType : `${entityType} ${entityId}`
}

/** A fact of an event as text: a text as it is, anything else as JSON writes it. */
const valueText = (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value))

/** Everything about an event that the columns do not show. Each value is rendered as text, never as markup. */
const AuditDetails = ({ event }: { event: AuditEvent }) => {
  const facts = Object.entries(event.detail)

  return (
    <div className="flex flex-col gap-2">
      {/* The row cuts the long ones: here they are whole. */}
      <p className="break-all">About: {aboutOf(event)}</p>
      <p className="break-all">IP address: {event.ip ?? EMPTY_CELL}</p>
      <p>User agent: {event.userAgent ?? EMPTY_CELL}</p>
      {facts.length === 0 ? (
        <p className="text-ink-muted">No further details.</p>
      ) : (
        <dl aria-label={`Details of event ${event.id}`} className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
          {facts.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="font-medium">{key}</dt>
              <dd className="break-all">{valueText(value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

/** One event as a row, with a second row under it for its details while the admin has them open. */
const AuditRow = ({ event }: { event: AuditEvent }) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <tr className="border-b border-line">
        <td data-label="When" className={`${CELL_CLASS} whitespace-nowrap`}>
          <time dateTime={event.occurredAt}>{momentOf(event.occurredAt)}</time>
        </td>
        <td data-label="Action" className={CELL_CLASS}>
          <OneLine className="max-w-32 @3xl:max-w-64">{event.action}</OneLine>
        </td>
        <td data-label="About" className={CELL_CLASS}>
          <OneLine className="max-w-28 @3xl:max-w-80">{aboutOf(event)}</OneLine>
        </td>
        <td data-label="IP address" className={CELL_CLASS}>
          <OneLine className="max-w-24 @3xl:max-w-80">{event.ip ?? EMPTY_CELL}</OneLine>
        </td>
        <td className={`${CELL_CLASS} text-right`}>
          <IconButton
            aria-expanded={open}
            label={`${open ? 'Hide' : 'Show'} details of event ${event.id}`}
            tooltip={open ? 'Hide event details' : 'Show event details'}
            onClick={() => {
              setOpen((value) => !value)
            }}
          >
            {open ? <IconChevronUp /> : <IconChevronDown />}
          </IconButton>
        </td>
      </tr>
      {open ? (
        <tr className="border-b border-line bg-canvas">
          <td colSpan={5} className="px-3 py-3 whitespace-normal">
            <AuditDetails event={event} />
          </td>
        </tr>
      ) : null}
    </>
  )
}

/** The columns, each with what the log is sorted by for it. The column of the details button comes after them. */
const COLUMNS: readonly (readonly [string, AuditEventSortField])[] = [
  ['When', 'OCCURRED_AT'],
  ['Action', 'ACTION'],
  ['About', 'ENTITY'],
  ['IP address', 'IP']
]

interface AuditTableProps {
  events: readonly AuditEvent[]
  /** The sort the page asks the service for. */
  sort: SortOrder<AuditEventSortField>
  onSort: (sort: SortOrder<AuditEventSortField>) => void
  /** What is typed in the columns' filters, by the field each column sorts by. */
  values: FilterValues
  onFilter: (column: string, value: FilterValue) => void
}

/**
 * A page of the audit log, in the order the service gave it. Not the `DataTable` of the other lists, because its rows open to show their
 * details; its headers and filters are theirs (`SortableHeader`, `FilterRow`).
 */
export const AuditTable = ({ events, sort, onSort, values, onFilter }: AuditTableProps) => (
  // `relative`: the hidden header text stays in the table's own scrolling area.
  <div className="@container relative overflow-x-auto rounded-box border border-line bg-surface">
    <table aria-label="Audit log events" className="stacked w-full text-left text-xs @3xl:text-sm">
      <thead>
        <tr className="border-b border-line">
          {COLUMNS.map(([title, field]) => (
            <SortableHeader key={field} field={field} sort={sort} onSort={onSort} className={`${CELL_CLASS} font-semibold`}>
              {title}
            </SortableHeader>
          ))}
          <th scope="col" className={CELL_CLASS}>
            <span className="sr-only">Details</span>
          </th>
        </tr>
        <FilterRow
          columns={[
            ...COLUMNS.map(([label, field]) => ({ key: field, label, filter: AUDIT_COLUMN_FILTERS[field] })),
            { key: 'details', label: 'Details', filter: undefined }
          ]}
          values={values}
          onFilter={onFilter}
        />
      </thead>
      <tbody>
        {events.map((event) => (
          <AuditRow key={event.id} event={event} />
        ))}
      </tbody>
    </table>
  </div>
)
