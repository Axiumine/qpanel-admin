import type { ServerFilter, ServerSortField } from '@gql/adminResource/graphql'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderDocument } from '@/api/operations/adminResource/datacenterProvider'
import { ProviderServersDocument } from '@/api/operations/adminResource/providerServers'
import { columnHelper } from '@/components/ui/DataTable'
import { ContentError } from '@/components/ui/ErrorToast'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { PagedTable } from '@/components/ui/PagedTable'
import { providerLoadFailure } from '@/datacenters/providerMessages'
import { dayOf } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'
import { SERVERS_LOAD_UNAVAILABLE } from '@/servers/messages'

interface Row {
  readonly id: string
  readonly name: string
  readonly notes?: string | null
  readonly idDatacenter: string
  readonly datacenterName: string
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts servers by, by column id. */
const SORT_FIELDS: Readonly<Partial<Record<string, ServerSortField>>> = {
  name: 'NAME',
  datacenterName: 'DATACENTER_NAME',
  createdAt: 'CREATED_AT'
}

/** How each column filters servers, by column id. */
const FILTERS: ListFilters<ServerFilter> = {
  name: { ...TEXT_FILTER, field: 'name' },
  datacenterName: { ...TEXT_FILTER, field: 'datacenterName' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenter-providers/$id/servers')

/**
 * `/datacenter-providers/$id/servers`: the servers of every datacenter of one provider, a page at a time, sorted and filtered by the
 * service (by datacenter and name at first). Read only: a server is added, edited and deleted on its datacenter's page. Always asked of the
 * service (`network-only`). A provider that is gone (`NOT_FOUND`) says so and shows nothing else.
 */
export const DatacenterProviderServersPage = () => {
  const { id } = route.useParams()
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<ServerSortField>()
  const [{ data: providerData, error: providerError }] = useQuery({
    query: DatacenterProviderDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: ProviderServersDocument,
    variables: {
      idDatacenterProvider: id,
      filter: toFilterInput(FILTERS, applied),
      sort: [...sort],
      limit: PAGE_SIZE,
      offset: offsetOf(page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const provider = providerData?.datacenterProvider

  if (provider === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Servers</h1>
        {providerError === undefined ? (
          <Loading label="Loading the provider…" />
        ) : (
          <ContentError message={providerLoadFailure(providerError)} cause={providerError} />
        )}
      </div>
    )
  }

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => {
        const { notes } = info.row.original

        return (
          <div className="flex flex-col">
            <Link to="/servers/$id" params={{ id: info.row.original.id }} className="text-brand underline">
              {info.getValue()}
            </Link>
            {notes ? <NoteText>{notes}</NoteText> : null}
          </div>
        )
      }
    }),
    column.accessor('datacenterName', {
      header: 'Datacenter',
      cell: (info) => (
        <Link to="/datacenters/$id" params={{ id: info.row.original.idDatacenter }} className="text-brand underline">
          {info.getValue()}
        </Link>
      )
    }),
    column.accessor('createdAt', { header: 'Purchased', cell: (info) => dayOf(info.getValue()) })
  ])

  const servers = data?.servers

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{`Servers of ${provider.name}`}</h1>

      {error === undefined ? null : (
        <LoadFailure
          message={SERVERS_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {servers === undefined && error === undefined ? <Loading label="Loading the servers…" /> : null}

      <PagedTable
        label="Servers"
        columns={columns}
        list={servers}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No servers yet."
      />
    </div>
  )
}
