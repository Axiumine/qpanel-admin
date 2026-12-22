import type { DomainSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DomainExportDocument } from '@/api/operations/adminResource/domainExport'
import { DomainsDocument } from '@/api/operations/adminResource/domains'
import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { ExpiryFilter } from '@/components/domains/ExpiryFilter'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { ExportButton } from '@/components/ui/ExportButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { SearchPicker } from '@/components/ui/SearchPicker'
import type { InvoiceFrequencyName } from '@/domains/frequency'
import { DOMAINS_LOAD_UNAVAILABLE } from '@/domains/messages'
import { aLabelTitle } from '@/domains/names'
import { type Option, useClientOptions, useRegistrarOptions, withAll } from '@/domains/options'
import { priceText } from '@/domains/price'
import { domainsCsv } from '@/export/domains'
import { csvFileName, downloadCsv } from '@/export/download'
import { readAll } from '@/export/readAll'
import { dayOf } from '@/lib/format'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly unicodeName: string
  readonly registrarName: string
  readonly idClient: string
  readonly clientName: string
  readonly expiresOn: string
  readonly daysToExpiry: number
  readonly priceCents: number
  readonly invoiceFrequency: InvoiceFrequencyName
}

/** The filters' entries that narrow nothing. */
const ALL_CLIENTS: Option = { id: '', label: 'All clients' }
const ALL_REGISTRARS: Option = { id: '', label: 'All registrars' }

/** The holders to narrow the list by, the archived ones too: a domain keeps its client. */
const useClientFilter = (search: string, paused: boolean) => withAll(useClientOptions(true, search, paused), search, ALL_CLIENTS)

const useRegistrarFilter = (search: string, paused: boolean) =>
  withAll(useRegistrarOptions(search, paused), search, ALL_REGISTRARS)

const column = columnHelper<Row>()

/** What each column sorts domains by, by column id. The time left is the day the domain expires, said another way. */
const SORT_FIELDS: Readonly<Partial<Record<string, DomainSortField>>> = {
  unicodeName: 'NAME',
  registrarName: 'REGISTRAR_NAME',
  clientName: 'CLIENT_NAME',
  expiresOn: 'EXPIRES_ON',
  daysToExpiry: 'EXPIRES_ON',
  priceCents: 'PRICE_CENTS'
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
  column.accessor('registrarName', { header: 'Registrar' }),
  column.accessor('clientName', {
    header: 'Client',
    cell: (info) => (
      <Link to="/clients/$id" params={{ id: info.row.original.idClient }} className="text-brand underline">
        {info.getValue()}
      </Link>
    )
  }),
  column.accessor('expiresOn', { header: 'Expires', cell: (info) => dayOf(info.getValue()) }),
  column.accessor('daysToExpiry', { header: 'Time left', cell: (info) => <ExpiryBadge daysToExpiry={info.getValue()} /> }),
  column.accessor('priceCents', {
    header: 'Price',
    cell: (info) => priceText(info.getValue(), info.row.original.invoiceFrequency)
  })
])

/**
 * `/domains`: the domains, a page at a time. Search, sort, page and every filter are the service's work and the page's state (the table
 * registers no feature that would do them here); any change but a page turn starts again from the first page. The filters are the
 * client, the registrar (each searched as the admin types, so that the hundred a list holds at most is no limit) and "Expiring within"
 * (the ones that have already expired are in it too). Always asked of the service
 * (`network-only`), for the reason the registrars list is.
 *
 * With no sort chosen the service picks one: by name, or soonest expiry first while "Expiring within" is on.
 */
export const DomainsPage = () => {
  const [search, setSearch] = useState('')
  const [holder, setHolder] = useState(ALL_CLIENTS)
  const [registrar, setRegistrar] = useState(ALL_REGISTRARS)
  const [expiringWithin, setExpiringWithin] = useState<number | null>(null)
  const { sort, onSort, page, setPage } = useSortedPaging<DomainSortField>()
  const client = useClient()
  // What the list is narrowed and ordered by: the export reads the same, every page of it.
  const filter = {
    search: search === '' ? null : search,
    sort: [...sort],
    idClient: holder.id === '' ? null : holder.id,
    idRegistrar: registrar.id === '' ? null : registrar.id,
    expiringWithinDays: expiringWithin
  }

  const [{ data, error }] = useQuery({
    query: DomainsDocument,
    variables: { ...filter, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const domains = data?.domains

  const exportCsv = async (): Promise<boolean> => {
    const rows = await readAll(async (paging) => {
      const variables = { ...filter, ...paging }
      const result = await client
        .query(DomainExportDocument, variables, { ...CTX_ADMIN_RESOURCE, requestPolicy: 'network-only' })
        .toPromise()

      // An answer with errors beside its rows would save blanks where a field failed: it counts as no answer.
      return (result.error === undefined ? result.data : undefined)?.domains
    })

    if (rows === undefined) return false

    downloadCsv(csvFileName('domains'), domainsCsv(rows))
    return true
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Domains</h1>
        <div className="flex items-center gap-2">
          <ExportButton label="Export domains as CSV" onExport={exportCsv} />
          <IconButton asChild variant="primary" label="New domain">
            <Link to="/domains/new">
              <IconPlus />
            </Link>
          </IconButton>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          label="Search domains"
          value={search}
          onSearch={(term) => {
            setSearch(term)
            setPage(1)
          }}
        />
        <SearchPicker
          label="Client"
          selected={holder}
          useSearch={useClientFilter}
          onSelect={(option) => {
            setHolder(option)
            setPage(1)
          }}
        />
        <SearchPicker
          label="Registrar"
          selected={registrar}
          useSearch={useRegistrarFilter}
          onSelect={(option) => {
            setRegistrar(option)
            setPage(1)
          }}
        />
      </div>

      <ExpiryFilter
        value={expiringWithin}
        onChange={(days) => {
          setExpiringWithin(days)
          setPage(1)
        }}
      />

      {error === undefined ? null : <FormError message={DOMAINS_LOAD_UNAVAILABLE} />}

      {domains === undefined && error === undefined ? <Loading label="Loading the domains…" /> : null}

      {domains === undefined ? null : (
        <>
          <DataTable
            label="Domains"
            columns={columns}
            rows={domains.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={onSort}
          />
          {domains.items.length === 0 ? <p className="text-sm text-ink-muted">No domains found.</p> : null}
          <Pagination page={page} shown={domains.items.length} total={domains.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
