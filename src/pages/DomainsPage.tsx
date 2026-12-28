import type { DomainFilter, DomainSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DomainExportDocument } from '@/api/operations/adminResource/domainExport'
import { DomainsDocument } from '@/api/operations/adminResource/domains'
import { RegistrarIconsDocument } from '@/api/operations/adminResource/registrarIcons'
import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { ExpiryBar } from '@/components/domains/ExpiryBar'
import { ExpiryFilter } from '@/components/domains/ExpiryFilter'
import { LanDomains } from '@/components/domains/LanDomains'
import { columnHelper } from '@/components/ui/DataTable'
import { ExportButton } from '@/components/ui/ExportButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconName } from '@/components/ui/IconName'
import { IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { SearchBox } from '@/components/ui/SearchBox'
import { SearchPicker } from '@/components/ui/SearchPicker'
import type { InvoiceFrequencyName } from '@/domains/frequency'
import { asPublic } from '@/domains/kind'
import { DOMAINS_LOAD_UNAVAILABLE } from '@/domains/messages'
import { aLabelTitle } from '@/domains/names'
import { type Option, useClientOptions, useRegistrarOptions, withAll } from '@/domains/options'
import { priceText } from '@/domains/price'
import { domainsCsv } from '@/export/domains'
import { saveCsv, wholeAnswer } from '@/export/saveCsv'
import { dayOf } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, MONEY_FILTER, NUMBER_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly unicodeName: string
  readonly registrarName: string
  readonly registrarIconDataUrl: string | null | undefined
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

/** How each column filters domains, by column id. The time left is in days, negative for an expired domain; the price in euros. */
const FILTERS: ListFilters<DomainFilter> = {
  unicodeName: { ...TEXT_FILTER, field: 'name' },
  registrarName: { ...TEXT_FILTER, field: 'registrarName' },
  clientName: { ...TEXT_FILTER, field: 'clientName' },
  expiresOn: { ...DATE_FILTER, field: 'expiresOn' },
  daysToExpiry: { ...NUMBER_FILTER, field: 'daysToExpiry' },
  priceCents: { ...MONEY_FILTER, field: 'priceCents' }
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
  column.accessor('registrarName', {
    header: 'Registrar',
    cell: (info) => <IconName name={info.getValue()} iconDataUrl={info.row.original.registrarIconDataUrl} />
  }),
  column.accessor('clientName', {
    header: 'Client',
    cell: (info) => (
      <Link to="/clients/$id" params={{ id: info.row.original.idClient }} className="text-brand underline">
        {info.getValue()}
      </Link>
    )
  }),
  column.accessor('expiresOn', { header: 'Expires', cell: (info) => dayOf(info.getValue()) }),
  column.accessor('daysToExpiry', {
    header: 'Time left',
    cell: (info) => (
      <span className="inline-flex items-center gap-2">
        <ExpiryBar daysToExpiry={info.getValue()} />
        <ExpiryBadge daysToExpiry={info.getValue()} />
      </span>
    )
  }),
  column.accessor('priceCents', {
    header: 'Price',
    cell: (info) => (info.getValue() === 0 ? 'Free' : priceText(info.getValue(), info.row.original.invoiceFrequency))
  })
])

/**
 * `/domains`: the public domains, a page at a time, and under them the LAN websites in a table of their own (`LanDomains`), which
 * nothing here narrows. Search, sort, page and every filter are the service's work and the page's state (the table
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
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DomainSortField>()
  const client = useClient()
  // What the list is narrowed and ordered by: the export reads the same, every page of it.
  const filter = {
    search: search === '' ? null : search,
    filter: toFilterInput(FILTERS, applied),
    sort: [...sort],
    idClient: holder.id === '' ? null : holder.id,
    idRegistrar: registrar.id === '' ? null : registrar.id,
    expiringWithinDays: expiringWithin
  }

  const [{ data, error, fetching }, reexecute] = useQuery({
    query: DomainsDocument,
    variables: { ...filter, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  // An icon is an ornament: the list does not wait for them, and one that cannot be read leaves the names as they are.
  const [{ data: iconData }] = useQuery({
    query: RegistrarIconsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const icons = new Map(iconData?.registrars.items.map((item) => [item.id, item.iconDataUrl]))
  const list = data?.domains
  const domains =
    list === undefined
      ? undefined
      : {
          total: list.total,
          items: list.items.map(asPublic).map((item) => ({ ...item, registrarIconDataUrl: icons.get(item.idRegistrar) }))
        }

  const exportCsv = (): Promise<boolean> =>
    saveCsv(
      'domains',
      async (paging) => {
        const variables = { ...filter, ...paging }
        const result = await client
          .query(DomainExportDocument, variables, { ...CTX_ADMIN_RESOURCE, requestPolicy: 'network-only' })
          .toPromise()

        return wholeAnswer(result)?.domains
      },
      (domains) => domainsCsv(domains.map(asPublic))
    )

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

      {error === undefined ? null : (
        <LoadFailure
          message={DOMAINS_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {domains === undefined && error === undefined ? <Loading label="Loading the domains…" /> : null}

      <PagedTable
        label="Domains"
        columns={columns}
        list={domains}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No domains found."
      />

      <LanDomains />
    </div>
  )
}
