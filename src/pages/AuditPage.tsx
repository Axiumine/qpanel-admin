import type { AuditEventSortField } from '@gql/adminResource/graphql'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { AuditActionsDocument } from '@/api/operations/adminResource/auditActions'
import { AuditEventsDocument } from '@/api/operations/adminResource/auditEvents'
import { AUDIT_COLUMN_FILTERS, EMPTY_AUDIT_DRAFT, toAuditFilter } from '@/audit/filter'
import { AUDIT_ACTIONS_UNAVAILABLE, AUDIT_LOAD_UNAVAILABLE } from '@/audit/messages'
import { AuditFilterForm } from '@/components/audit/AuditFilterForm'
import { AuditTable } from '@/components/audit/AuditTable'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

/**
 * `/audit`: the audit log, a page at a time, newest first until a column is chosen, with its filters. Reading it writes nothing and there
 * is nothing here to change. Filters (the form's and the columns'), sort and page are the service's work and the page's state; new filters
 * or another sort start again from the first page. Always asked of the service (`network-only`), for the reason the registrars list is: the log grows with
 * everything the admin does.
 */
export const AuditPage = () => {
  const [filter, setFilter] = useState(() => toAuditFilter(EMPTY_AUDIT_DRAFT))
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<AuditEventSortField>()

  const [actions] = useQuery({ query: AuditActionsDocument, context: CTX_ADMIN_RESOURCE, requestPolicy: 'network-only' })
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: AuditEventsDocument,
    variables: {
      filter: { ...filter, ...toFilterInput(AUDIT_COLUMN_FILTERS, applied) },
      sort: [...sort],
      limit: PAGE_SIZE,
      offset: offsetOf(page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const events = data?.auditEvents

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Audit log</h1>

      <AuditFilterForm
        actions={actions.data?.auditActions ?? []}
        onApply={(next) => {
          setFilter(next)
          setPage(1)
        }}
      />

      {actions.error === undefined ? null : <ErrorToast message={AUDIT_ACTIONS_UNAVAILABLE} cause={actions.error} />}

      {error === undefined ? null : (
        <LoadFailure
          message={AUDIT_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {events === undefined && error === undefined ? <Loading label="Loading the audit log…" /> : null}

      {events === undefined ? null : (
        <>
          <AuditTable events={events.items} sort={sort} onSort={onSort} values={filters} onFilter={onFilter} />
          {events.total === 0 ? <p className="text-sm text-ink-muted">No events found.</p> : null}
          <Pagination page={page} shown={events.items.length} total={events.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
