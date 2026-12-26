import type { RegistrarFilter, RegistrarSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DeleteRegistrarDocument } from '@/api/operations/adminResource/deleteRegistrar'
import { RegistrarsDocument } from '@/api/operations/adminResource/registrars'
import { columnHelper } from '@/components/ui/DataTable'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconName } from '@/components/ui/IconName'
import { IconPen, IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { SearchBox } from '@/components/ui/SearchBox'
import { WebLink } from '@/components/ui/WebLink'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useRowDelete } from '@/lists/useRowDelete'
import { useSortedPaging } from '@/lists/useSortedPaging'
import { registrarDeleteFailure, REGISTRARS_LOAD_UNAVAILABLE } from '@/registrars/messages'

interface Row {
  readonly id: string
  readonly name: string
  readonly websiteUrl?: string | null
  readonly iconDataUrl?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts registrars by, by column id. The icon and the actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, RegistrarSortField>>> = {
  name: 'NAME',
  websiteUrl: 'WEBSITE_URL',
  createdAt: 'CREATED_AT'
}

/** How each column filters registrars, by column id. */
const FILTERS: ListFilters<RegistrarFilter> = {
  name: { ...TEXT_FILTER, field: 'name' },
  websiteUrl: { ...TEXT_FILTER, field: 'websiteUrl' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

/**
 * `/settings/registrars`: the registrars, a page at a time. Search, sort and page are the service's work (the table registers none of the
 * features that would do them here), and any of the three starts again from the first page.
 *
 * The query always asks the service (`network-only`): a list drawn from the cache after a registrar was created, edited or deleted
 * elsewhere would show the old rows. A delete answers `true` and names no type, so the page asks again itself.
 */
export const RegistrarsPage = () => {
  const client = useClient()
  const [search, setSearch] = useState('')
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<RegistrarSortField>()
  const [{ data, error }, reexecute] = useQuery({
    query: RegistrarsDocument,
    variables: {
      search: search === '' ? null : search,
      filter: toFilterInput(FILTERS, applied),
      sort: [...sort],
      limit: PAGE_SIZE,
      offset: offsetOf(page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  /** `refusal` says why the last delete was refused. One that worked is said in a toast. */
  const { refusal, remove } = useRowDelete<Row>(async (row) => {
    const result = await client.mutation(DeleteRegistrarDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    return result.data?.deleteRegistrar === true ? null : registrarDeleteFailure(result.error)
  }, reexecute)

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => <IconName name={info.getValue()} iconDataUrl={info.row.original.iconDataUrl} />
    }),
    column.accessor('websiteUrl', {
      header: 'Website',
      cell: (info) => {
        const url = info.getValue()

        // Cut to its room, and whole in its tooltip, so that the columns after it stay in sight.
        return url == null ? EMPTY_CELL : <WebLink address={url} className="block max-w-40 truncate @3xl:max-w-80" />
      }
    }),
    column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: (info) => {
        const row = info.row.original

        return (
          <div className="flex gap-2">
            <IconButton asChild label={`Edit registrar ${row.name}`} tooltip="Edit registrar">
              <Link to="/settings/registrars/$id/edit" params={{ id: row.id }}>
                <IconPen />
              </Link>
            </IconButton>
            <DeleteButton
              action="Delete registrar"
              label={`Delete registrar ${row.name}`}
              title="Delete this registrar?"
              description={`${row.name} will be deleted. This cannot be undone.`}
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  const registrars = data?.registrars

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Registrars</h1>
        <IconButton asChild variant="primary" label="New registrar">
          <Link to="/settings/registrars/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      <SearchBox
        label="Search registrars"
        value={search}
        onSearch={(term) => {
          setSearch(term)
          setPage(1)
        }}
      />

      {refusal === null ? null : <FormError message={refusal} />}
      {error === undefined ? null : (
        <LoadFailure
          message={REGISTRARS_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {registrars === undefined && error === undefined ? <Loading label="Loading the registrars…" /> : null}

      <PagedTable
        label="Registrars"
        columns={columns}
        list={registrars}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No registrars found."
      />
    </div>
  )
}
