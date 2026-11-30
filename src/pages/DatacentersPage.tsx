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
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { datacenterDeleteFailure, DATACENTERS_LOAD_UNAVAILABLE } from '@/datacenters/messages'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import type { ListSort } from '@/lists/listState'
import { offsetOf, PAGE_SIZE, toggleSort } from '@/lists/listState'

interface Row {
  readonly id: string
  readonly name: string
  readonly provider?: string | null
  readonly region?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** The columns the service can sort datacenters by, by column id. The provider, the region and the actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, DatacenterSortField>>> = { name: 'NAME', createdAt: 'CREATED_AT' }

const INITIAL_SORT: ListSort<DatacenterSortField> = { field: 'NAME', direction: 'ASC' }

/** What the page says after a delete: a failure in the red box, a success in plain text. */
interface Answer {
  readonly message: string
  readonly failed: boolean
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
  const [sort, setSort] = useState(INITIAL_SORT)
  const [page, setPage] = useState(1)
  const [answer, setAnswer] = useState<Answer | null>(null)

  const [{ data, error }, reexecute] = useQuery({
    query: DatacentersDocument,
    variables: { search: search === '' ? null : search, sort, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteDatacenterDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteDatacenter !== true) {
      setAnswer({ message: datacenterDeleteFailure(result.error), failed: true })
      return
    }

    setAnswer({ message: `Deleted ${row.name}.`, failed: false })
    reexecute()
  }

  const columns = column.columns([
    column.accessor('name', { header: 'Name' }),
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

      {answer === null ? null : answer.failed ? (
        <FormError message={answer.message} />
      ) : (
        <p role="status" className="text-sm">
          {answer.message}
        </p>
      )}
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
            onSort={(field) => {
              setSort(toggleSort(sort, field))
              setPage(1)
            }}
          />
          {datacenters.items.length === 0 ? <p className="text-sm text-ink-muted">No datacenters found.</p> : null}
          <Pagination page={page} shown={datacenters.items.length} total={datacenters.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
