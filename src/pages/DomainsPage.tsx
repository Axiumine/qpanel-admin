import type { DomainSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DomainsDocument } from '@/api/operations/adminResource/domains'
import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { ExpiryFilter } from '@/components/domains/ExpiryFilter'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { SelectField } from '@/components/ui/SelectField'
import type { InvoiceFrequencyName } from '@/domains/frequency'
import { DOMAINS_LOAD_UNAVAILABLE, OPTIONS_UNAVAILABLE } from '@/domains/messages'
import { aLabelTitle } from '@/domains/names'
import { useClientOptions, useRegistrarOptions } from '@/domains/options'
import { priceText } from '@/domains/price'
import type { ListSort } from '@/lists/listState'
import { offsetOf, PAGE_SIZE, toggleSort } from '@/lists/listState'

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

const column = columnHelper<Row>()

/** The columns the service can sort domains by, by column id. The registrar, the client and the time left have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, DomainSortField>>> = {
  unicodeName: 'NAME',
  expiresOn: 'EXPIRES_ON',
  priceCents: 'PRICE_CENTS'
}

/** The sort the service applies when none is named, and the one the page names: by name, or soonest expiry first while "Expiring within" is on. */
const BY_NAME: ListSort<DomainSortField> = { field: 'NAME', direction: 'ASC' }
const SOONEST_FIRST: ListSort<DomainSortField> = { field: 'EXPIRES_ON', direction: 'ASC' }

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
  column.accessor('expiresOn', { header: 'Expires' }),
  column.accessor('daysToExpiry', { header: 'Time left', cell: (info) => <ExpiryBadge daysToExpiry={info.getValue()} /> }),
  column.accessor('priceCents', {
    header: 'Price',
    cell: (info) => priceText(info.getValue(), info.row.original.invoiceFrequency)
  })
])

/**
 * `/domains`: the domains, a page at a time. Search, sort, page and every filter are the service's work and the page's state (the table
 * registers no feature that would do them here); any change but a page turn starts again from the first page. The filters are the
 * client, the registrar and "Expiring within" (the ones that have already expired are in it too). Always asked of the service
 * (`network-only`), for the reason the registrars list is.
 *
 * The sort is named every time: what the admin chose, else what the service would pick, which the header must show.
 */
export const DomainsPage = () => {
  const [search, setSearch] = useState('')
  const [idClient, setIdClient] = useState('')
  const [idRegistrar, setIdRegistrar] = useState('')
  const [expiringWithin, setExpiringWithin] = useState<number | null>(null)
  const [chosenSort, setChosenSort] = useState<ListSort<DomainSortField> | null>(null)
  const [page, setPage] = useState(1)
  const clients = useClientOptions(true)
  const registrars = useRegistrarOptions()

  const sort = chosenSort ?? (expiringWithin === null ? BY_NAME : SOONEST_FIRST)

  const [{ data, error }] = useQuery({
    query: DomainsDocument,
    variables: {
      search: search === '' ? null : search,
      sort,
      limit: PAGE_SIZE,
      offset: offsetOf(page),
      idClient: idClient === '' ? null : idClient,
      idRegistrar: idRegistrar === '' ? null : idRegistrar,
      expiringWithinDays: expiringWithin
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const domains = data?.domains

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Domains</h1>
        <IconButton asChild variant="primary" label="New domain">
          <Link to="/domains/new">
            <IconPlus />
          </Link>
        </IconButton>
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
        <SelectField
          label="Client"
          value={idClient}
          onChange={(event) => {
            setIdClient(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All clients</option>
          {clients.page?.options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Registrar"
          value={idRegistrar}
          onChange={(event) => {
            setIdRegistrar(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All registrars</option>
          {registrars.page?.options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <ExpiryFilter
        value={expiringWithin}
        onChange={(days) => {
          setExpiringWithin(days)
          setPage(1)
        }}
      />

      {clients.failed || registrars.failed ? <FormError message={OPTIONS_UNAVAILABLE} /> : null}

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
            onSort={(field) => {
              setChosenSort(toggleSort(sort, field))
              setPage(1)
            }}
          />
          {domains.items.length === 0 ? <p className="text-sm text-ink-muted">No domains found.</p> : null}
          <Pagination page={page} shown={domains.items.length} total={domains.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
