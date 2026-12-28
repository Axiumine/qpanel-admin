import type { DomainFilter, DomainSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { LanDomainsDocument } from '@/api/operations/adminResource/lanDomains'
import { columnHelper } from '@/components/ui/DataTable'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { LAN_DOMAINS_LOAD_UNAVAILABLE } from '@/domains/messages'
import { aLabelTitle } from '@/domains/names'
import { EMPTY_CELL } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly unicodeName: string
  readonly idClient?: string | null
  readonly clientName?: string | null
}

const column = columnHelper<Row>()

/** What each column sorts the websites by, by column id. */
const SORT_FIELDS: Readonly<Partial<Record<string, DomainSortField>>> = {
  unicodeName: 'NAME',
  clientName: 'CLIENT_NAME'
}

/** How each column filters them, by column id. */
const FILTERS: ListFilters<DomainFilter> = {
  unicodeName: { ...TEXT_FILTER, field: 'name' },
  clientName: { ...TEXT_FILTER, field: 'clientName' }
}

const columns = column.columns([
  column.accessor('unicodeName', {
    header: 'Name',
    cell: (info) => (
      <Link
        to="/domains/$id"
        params={{ id: info.row.original.id }}
        title={aLabelTitle(info.getValue(), info.row.original.name)}
        className="text-brand underline"
      >
        {info.getValue()}
      </Link>
    )
  }),
  column.accessor('clientName', {
    header: 'Client',
    cell: (info) => {
      const { idClient } = info.row.original

      return idClient ? (
        <Link to="/clients/$id" params={{ id: idClient }} className="text-brand underline">
          {info.getValue()}
        </Link>
      ) : (
        EMPTY_CELL
      )
    }
  })
])

/**
 * The LAN websites, on the domains page under the public domains: a table of their own, with its own way to add one, a page at a
 * time, sorted and filtered by the service. They have no registrar, expiry or price, so nothing above this section narrows them. With
 * none at all there is no table, only a line that says so; a column filter that hides every row keeps the table, to be emptied.
 */
export const LanDomains = () => {
  const headingId = useId()
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DomainSortField>()
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: LanDomainsDocument,
    variables: { filter: toFilterInput(FILTERS, applied), sort: [...sort], limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const list = data?.domains
  // Nothing was ever typed in a filter, so nothing can be hiding a website.
  const none = list?.total === 0 && Object.keys(filters).length === 0

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-lg font-semibold">
          LAN websites
        </h2>
        <IconButton asChild variant="primary" label="New LAN website">
          <Link to="/domains/lan/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      {error === undefined ? null : (
        <LoadFailure
          message={LAN_DOMAINS_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {list === undefined && error === undefined ? <Loading label="Loading the LAN websites…" /> : null}

      {none ? (
        <p className="text-sm text-ink-muted">No LAN websites yet.</p>
      ) : (
        <PagedTable
          label="LAN websites"
          columns={columns}
          list={list}
          sort={sort}
          sortFields={SORT_FIELDS}
          onSort={onSort}
          filters={FILTERS}
          values={filters}
          onFilter={onFilter}
          page={page}
          onPageChange={setPage}
          empty="No LAN websites found."
        />
      )}
    </section>
  )
}
