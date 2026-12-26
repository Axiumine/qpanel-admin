import type { DatacenterProviderFilter, DatacenterProviderSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProvidersDocument } from '@/api/operations/adminResource/datacenterProviders'
import { DeleteDatacenterProviderDocument } from '@/api/operations/adminResource/deleteDatacenterProvider'
import { StoredPassword } from '@/components/instances/StoredPassword'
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
import { providerDeleteFailure, PROVIDERS_LOAD_UNAVAILABLE } from '@/datacenters/providerMessages'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useRowDelete } from '@/lists/useRowDelete'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly websiteUrl?: string | null
  readonly username?: string | null
  readonly secretId?: string | null
  readonly logoDataUrl?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts providers by, by column id. Of a password, only whether there is one. The actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, DatacenterProviderSortField>>> = {
  name: 'NAME',
  websiteUrl: 'WEBSITE_URL',
  username: 'USERNAME',
  password: 'HAS_PASSWORD',
  createdAt: 'CREATED_AT'
}

/** How each column filters providers, by column id. Of a password, only whether there is one: its value is never asked about. */
const FILTERS: ListFilters<DatacenterProviderFilter> = {
  name: { ...TEXT_FILTER, field: 'name' },
  websiteUrl: { ...TEXT_FILTER, field: 'websiteUrl' },
  username: { ...TEXT_FILTER, field: 'username' },
  password: {
    kind: 'choice',
    field: 'hasPassword',
    options: [
      { value: 'set', label: 'Set', input: true },
      { value: 'none', label: 'Not set', input: false }
    ]
  },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

/**
 * `/settings/datacenter-providers`: the providers a datacenter may name, a page at a time. Search, sort and page are the service's
 * work, as on the registrars. A stored password is masked until the eye reveals it (`StoredPassword`).
 *
 * The query always asks the service (`network-only`): a list drawn from the cache after a provider was created, edited or deleted
 * elsewhere would show the old rows.
 */
export const DatacenterProvidersPage = () => {
  const client = useClient()
  const [search, setSearch] = useState('')
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DatacenterProviderSortField>()
  const [{ data, error }, reexecute] = useQuery({
    query: DatacenterProvidersDocument,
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
    const result = await client.mutation(DeleteDatacenterProviderDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    return result.data?.deleteDatacenterProvider === true ? null : providerDeleteFailure(result.error)
  }, reexecute)

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => <IconName name={info.getValue()} iconDataUrl={info.row.original.logoDataUrl} />
    }),
    column.accessor('websiteUrl', {
      header: 'Website',
      cell: (info) => {
        const url = info.getValue()

        return url == null ? EMPTY_CELL : <WebLink address={url} className="block max-w-40 truncate @3xl:max-w-80" />
      }
    }),
    column.accessor('username', { header: 'Username', cell: (info) => info.getValue() ?? EMPTY_CELL }),
    column.display({
      id: 'password',
      header: 'Password',
      cell: (info) => <StoredPassword secretId={info.row.original.secretId ?? null} owner={info.row.original.name} />
    }),
    column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: (info) => {
        const row = info.row.original

        return (
          <div className="flex gap-2">
            <IconButton asChild label={`Edit datacenter provider ${row.name}`} tooltip="Edit datacenter provider">
              <Link to="/settings/datacenter-providers/$id/edit" params={{ id: row.id }}>
                <IconPen />
              </Link>
            </IconButton>
            <DeleteButton
              action="Delete datacenter provider"
              label={`Delete datacenter provider ${row.name}`}
              title="Delete this datacenter provider?"
              description={`${row.name} will be deleted, with its stored password. This cannot be undone.`}
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  const providers = data?.datacenterProviders

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Datacenter providers</h1>
        <IconButton asChild variant="primary" label="New datacenter provider">
          <Link to="/settings/datacenter-providers/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      <SearchBox
        label="Search datacenter providers"
        value={search}
        onSearch={(term) => {
          setSearch(term)
          setPage(1)
        }}
      />

      {refusal === null ? null : <FormError message={refusal} />}
      {error === undefined ? null : (
        <LoadFailure
          message={PROVIDERS_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {providers === undefined && error === undefined ? <Loading label="Loading the datacenter providers…" /> : null}

      <PagedTable
        label="Datacenter providers"
        columns={columns}
        list={providers}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No datacenter providers found."
      />
    </div>
  )
}
