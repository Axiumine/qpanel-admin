import type { ClientSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientExportDocument } from '@/api/operations/adminResource/clientExport'
import { ClientsDocument } from '@/api/operations/adminResource/clients'
import { CLIENTS_LOAD_UNAVAILABLE } from '@/clients/messages'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { ExportButton } from '@/components/ui/ExportButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { OneLine } from '@/components/ui/OneLine'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { clientsCsv } from '@/export/clients'
import { csvFileName, downloadCsv } from '@/export/download'
import { readAll } from '@/export/readAll'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly legalName: string
  readonly tradingName?: string | null
  readonly city?: string | null
  readonly email?: string | null
  readonly archivedAt?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts clients by, by column id. */
const SORT_FIELDS: Readonly<Partial<Record<string, ClientSortField>>> = {
  legalName: 'LEGAL_NAME',
  tradingName: 'TRADING_NAME',
  city: 'CITY',
  email: 'EMAIL',
  status: 'STATUS',
  createdAt: 'CREATED_AT'
}

const orDash = (value: string | null | undefined): string => value ?? EMPTY_CELL

const columns = column.columns([
  column.accessor('legalName', {
    header: 'Legal name',
    cell: (info) => (
      <Link to="/clients/$id" params={{ id: info.row.original.id }} className="text-brand underline">
        {info.getValue()}
      </Link>
    )
  }),
  column.accessor('tradingName', { header: 'Trading name', cell: (info) => orDash(info.getValue()) }),
  column.accessor('city', { header: 'City', cell: (info) => orDash(info.getValue()) }),
  column.accessor('email', {
    header: 'Email',
    // An address has few places to break: it is cut, and whole in its tooltip, so that the columns after it stay in sight.
    cell: (info) => <OneLine className="max-w-36 @3xl:max-w-80">{orDash(info.getValue())}</OneLine>
  }),
  column.display({
    id: 'status',
    header: 'Status',
    cell: (info) => (info.row.original.archivedAt == null ? 'Active' : 'Archived')
  }),
  column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) })
])

/**
 * `/clients`: the clients, a page at a time, archived ones left out unless "Show archived" is on. Search, sort, page and the toggle are
 * the service's work and the page's state (the table registers no feature that would do them here); any change but a page turn starts
 * again from the first page. Always asked of the service (`network-only`), for the reason the registrars list is.
 */
export const ClientsPage = () => {
  const [search, setSearch] = useState('')
  const { sort, onSort, page, setPage } = useSortedPaging<ClientSortField>()
  const [includeArchived, setIncludeArchived] = useState(false)
  const client = useClient()
  // What the list is narrowed and ordered by: the export reads the same, every page of it.
  const filter = { search: search === '' ? null : search, sort: [...sort], includeArchived }

  const [{ data, error }] = useQuery({
    query: ClientsDocument,
    variables: { ...filter, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const clients = data?.clients

  const exportCsv = async (): Promise<boolean> => {
    const rows = await readAll(async (paging) => {
      const variables = { ...filter, ...paging }
      const result = await client
        .query(ClientExportDocument, variables, { ...CTX_ADMIN_RESOURCE, requestPolicy: 'network-only' })
        .toPromise()

      // An answer with errors beside its rows would save blanks where a field failed: it counts as no answer.
      return (result.error === undefined ? result.data : undefined)?.clients
    })

    if (rows === undefined) return false

    downloadCsv(csvFileName('clients'), clientsCsv(rows))
    return true
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Clients</h1>
        <div className="flex items-center gap-2">
          <ExportButton label="Export clients as CSV" onExport={exportCsv} />
          <IconButton asChild variant="primary" label="New client">
            <Link to="/clients/new">
              <IconPlus />
            </Link>
          </IconButton>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <SearchBox
          label="Search clients"
          value={search}
          onSearch={(term) => {
            setSearch(term)
            setPage(1)
          }}
        />
        <CheckboxField
          label="Show archived"
          checked={includeArchived}
          onChange={(event) => {
            setIncludeArchived(event.target.checked)
            setPage(1)
          }}
        />
      </div>

      {error === undefined ? null : <FormError message={CLIENTS_LOAD_UNAVAILABLE} />}

      {clients === undefined && error === undefined ? <Loading label="Loading the clients…" /> : null}

      {clients === undefined ? null : (
        <>
          <DataTable
            label="Clients"
            columns={columns}
            rows={clients.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={onSort}
          />
          {clients.items.length === 0 ? <p className="text-sm text-ink-muted">No clients found.</p> : null}
          <Pagination page={page} shown={clients.items.length} total={clients.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
