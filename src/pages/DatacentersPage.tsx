import type { DatacenterSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacentersDocument } from '@/api/operations/adminResource/datacenters'
import { DeleteDatacenterDocument } from '@/api/operations/adminResource/deleteDatacenter'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconServer, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { datacenterDeleteFailure, DATACENTERS_LOAD_UNAVAILABLE } from '@/datacenters/messages'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly provider?: string | null
  readonly region?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts datacenters by, by column id. The actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, DatacenterSortField>>> = {
  name: 'NAME',
  provider: 'PROVIDER',
  region: 'REGION',
  createdAt: 'CREATED_AT'
}

/**
 * `/datacenters`: the datacenters, a page at a time. Search, sort and page are the service's work (the table registers none of the
 * features that would do them here), and any of the three starts again from the first page.
 *
 * The query always asks the service (`network-only`): a list drawn from the cache after a datacenter was created, edited or deleted
 * elsewhere would show the old rows. A delete answers `true` and names no type, so the page asks again itself.
 */
export const DatacentersPage = () => {
  const client = useClient()
  const [search, setSearch] = useState('')
  const { sort, onSort, page, setPage } = useSortedPaging<DatacenterSortField>()
  /** Why the last delete was refused. One that worked is said in a toast. */
  const [refusal, setRefusal] = useState<string | null>(null)
  const toasts = useToasts()

  const [{ data, error }, reexecute] = useQuery({
    query: DatacentersDocument,
    variables: { search: search === '' ? null : search, sort: [...sort], limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteDatacenterDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteDatacenter !== true) {
      setRefusal(datacenterDeleteFailure(result.error))
      return
    }

    setRefusal(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reexecute()
  }

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => (
        <Link to="/datacenters/$id" params={{ id: info.row.original.id }} className="text-brand underline">
          {info.getValue()}
        </Link>
      )
    }),
    column.accessor('provider', { header: 'Provider', cell: (info) => info.getValue() ?? EMPTY_CELL }),
    column.accessor('region', { header: 'Region', cell: (info) => info.getValue() ?? EMPTY_CELL }),
    column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: (info) => {
        const row = info.row.original

        return (
          <div className="flex gap-2">
            <IconButton asChild label={`Servers of datacenter ${row.name}`} tooltip="Add or manage servers">
              <Link to="/datacenters/$id" params={{ id: row.id }}>
                <IconServer />
              </Link>
            </IconButton>
            <IconButton asChild label={`Edit datacenter ${row.name}`} tooltip="Edit datacenter">
              <Link to="/datacenters/$id/edit" params={{ id: row.id }}>
                <IconPen />
              </Link>
            </IconButton>
            <ConfirmDialog
              trigger={
                <IconButton variant="danger" label={`Delete datacenter ${row.name}`} tooltip="Delete datacenter">
                  <IconTrash />
                </IconButton>
              }
              title="Delete this datacenter?"
              description={`${row.name} will be deleted. This cannot be undone.`}
              confirmText="Delete"
              confirmLabel="Delete datacenter"
              confirmIcon={<IconTrash />}
              cancelLabel="Cancel deletion"
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  const datacenters = data?.datacenters

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Datacenters</h1>
        <IconButton asChild variant="primary" label="New datacenter">
          <Link to="/datacenters/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      <SearchBox
        label="Search datacenters"
        value={search}
        onSearch={(term) => {
          setSearch(term)
          setPage(1)
        }}
      />

      {refusal === null ? null : <FormError message={refusal} />}
      {error === undefined ? null : <FormError message={DATACENTERS_LOAD_UNAVAILABLE} />}

      {datacenters === undefined && error === undefined ? <Loading label="Loading the datacenters…" /> : null}

      {datacenters === undefined ? null : (
        <>
          <DataTable
            label="Datacenters"
            columns={columns}
            rows={datacenters.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={onSort}
          />
          {datacenters.items.length === 0 ? <p className="text-sm text-ink-muted">No datacenters found.</p> : null}
          <Pagination page={page} shown={datacenters.items.length} total={datacenters.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
