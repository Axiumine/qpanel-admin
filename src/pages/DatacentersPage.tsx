import type { DatacenterFilter, DatacenterSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterMapDocument } from '@/api/operations/adminResource/datacenterMap'
import { DatacentersDocument } from '@/api/operations/adminResource/datacenters'
import { DeleteDatacenterDocument } from '@/api/operations/adminResource/deleteDatacenter'
import { DatacenterMapSection } from '@/components/datacenters/DatacenterMapSection'
import { GeoPlaceName } from '@/components/datacenters/GeoPlaceName'
import { columnHelper } from '@/components/ui/DataTable'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconName } from '@/components/ui/IconName'
import { IconPen, IconPlus, IconServer } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { SearchBox } from '@/components/ui/SearchBox'
import { datacenterDeleteFailure, DATACENTERS_LOAD_UNAVAILABLE } from '@/datacenters/messages'
import { useProviderLogos } from '@/datacenters/useProviderLogos'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useRowDelete } from '@/lists/useRowDelete'
import { useSortedPaging } from '@/lists/useSortedPaging'

interface Row {
  readonly id: string
  readonly name: string
  readonly idDatacenterProvider?: string | null
  readonly providerName?: string | null
  readonly region?: string | null
  readonly geoRegion?: { readonly name: string; readonly latitude: number; readonly longitude: number } | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts datacenters by, by column id. The actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, DatacenterSortField>>> = {
  name: 'NAME',
  providerName: 'PROVIDER',
  region: 'REGION',
  geoRegion: 'GEO_REGION',
  createdAt: 'CREATED_AT'
}

/** How each column filters datacenters, by column id. */
const FILTERS: ListFilters<DatacenterFilter> = {
  name: { ...TEXT_FILTER, field: 'name' },
  providerName: { ...TEXT_FILTER, field: 'providerName' },
  region: { ...TEXT_FILTER, field: 'region' },
  geoRegion: { ...TEXT_FILTER, field: 'geoRegion' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

/**
 * `/datacenters`: the datacenters, a page at a time. A provider's name opens the servers of all its datacenters. Search, sort and page are the service's work (the table registers none of the
 * features that would do them here), and any of the three starts again from the first page. Under the table, the map of the datacenters.
 *
 * The query always asks the service (`network-only`): a list drawn from the cache after a datacenter was created, edited or deleted
 * elsewhere would show the old rows. A delete answers `true` and names no type, so the page asks again itself.
 */
export const DatacentersPage = () => {
  const client = useClient()
  const [search, setSearch] = useState('')
  const logoOf = useProviderLogos()
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DatacenterSortField>()
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: DatacentersDocument,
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

  // The map shows every datacenter with a GEO Region, whatever the table is showing, and the view it was left at.
  const [{ data: mapData, error: mapError, fetching: mapFetching }, reexecuteMap] = useQuery({
    query: DatacenterMapDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const reloadMap = () => {
    reexecuteMap()
  }
  // A refused query answers `data: null`: no map, and not a map without locations.
  const map = mapData?.datacenterMap

  /** A refused delete is said in a toast, and so is one that worked. */
  const { remove } = useRowDelete<Row>(
    async (row) => {
      const result = await client.mutation(DeleteDatacenterDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

      return result.data?.deleteDatacenter === true ? null : datacenterDeleteFailure(result.error)
    },
    () => {
      reexecute()
      reloadMap()
    }
  )

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => (
        <Link to="/datacenters/$id" params={{ id: info.row.original.id }} className="text-brand underline">
          {info.getValue()}
        </Link>
      )
    }),
    column.accessor('providerName', {
      header: 'Provider',
      cell: (info) => {
        const name = info.getValue()

        const { idDatacenterProvider } = info.row.original

        // A provider's name comes with its id.
        return name == null ? (
          EMPTY_CELL
        ) : (
          <Link
            to="/datacenter-providers/$id/servers"
            params={{ id: idDatacenterProvider as string }}
            className="text-brand underline"
          >
            <IconName name={name} iconDataUrl={logoOf(idDatacenterProvider)} />
          </Link>
        )
      }
    }),
    column.accessor('region', { header: 'Region', cell: (info) => info.getValue() ?? EMPTY_CELL }),
    column.accessor('geoRegion', {
      header: 'GEO Region',
      cell: (info) => {
        const place = info.getValue()

        return place ? <GeoPlaceName place={place} /> : EMPTY_CELL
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
            <DeleteButton
              action="Delete datacenter"
              label={`Delete datacenter ${row.name}`}
              title="Delete this datacenter?"
              description={`${row.name} will be deleted. This cannot be undone.`}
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
      {error === undefined ? null : (
        <LoadFailure
          message={DATACENTERS_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {datacenters === undefined && error === undefined ? <Loading label="Loading the datacenters…" /> : null}

      <PagedTable
        label="Datacenters"
        columns={columns}
        list={datacenters}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No datacenters found."
      />

      <DatacenterMapSection
        map={
          map === undefined
            ? undefined
            : {
                view: map.view ?? null,
                locations: map.locations.map((location) => ({
                  ...location,
                  providerLogoDataUrl: logoOf(location.idDatacenterProvider)
                }))
              }
        }
        error={mapError}
        busy={mapFetching}
        onRetry={reloadMap}
      />
    </div>
  )
}
