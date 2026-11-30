import type { DbInstanceSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { SelectField } from '@/components/ui/SelectField'
import { useDatacenterOptions } from '@/datacenters/options'
import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL, environmentOf, ENVIRONMENTS } from '@/domains/environment'
import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_LABEL, engineOf, ENGINES, topologyLabel } from '@/instances/engines'
import { datacentersText, environmentsText, nodesText } from '@/instances/labels'
import { DATACENTERS_FILTER_UNAVAILABLE, INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'
import { dayOf } from '@/lib/format'
import type { ListSort } from '@/lists/listState'
import { offsetOf, PAGE_SIZE, toggleSort } from '@/lists/listState'

interface Row {
  readonly id: string
  readonly engine: EngineName
  readonly name: string
  readonly version?: string | null
  readonly topology: TopologyName
  readonly environments: readonly EnvironmentName[]
  readonly nodes: readonly { readonly id: string; readonly idDatacenter: string; readonly datacenterName: string }[]
  readonly createdAt: string
}

const column = columnHelper<Row>()

/**
 * The columns the service can sort instances by, by column id. The engine, the topology, the datacenters, the environments and the
 * nodes have no sort.
 */
const SORT_FIELDS: Readonly<Partial<Record<string, DbInstanceSortField>>> = { name: 'NAME', createdAt: 'CREATED_AT' }

const INITIAL_SORT: ListSort<DbInstanceSortField> = { field: 'NAME', direction: 'ASC' }

const columns = column.columns([
  column.accessor('name', {
    header: 'Name',
    cell: (info) => (
      <Link to="/instances/$id" params={{ id: info.row.original.id }} className="text-brand underline">
        {info.getValue()}
      </Link>
    )
  }),
  column.accessor('engine', { header: 'Engine', cell: (info) => ENGINE_LABEL[info.getValue()] }),
  column.accessor('topology', {
    header: 'Topology',
    cell: (info) => topologyLabel(info.row.original.engine, info.getValue())
  }),
  column.display({
    id: 'datacenter',
    header: 'Datacenter',
    // A list of names can be long: it wraps inside its column, which keeps a width to be read in, and so can a name with no space.
    cell: (info) => <span className="block min-w-32 wrap-anywhere">{datacentersText(info.row.original.nodes)}</span>
  }),
  column.accessor('environments', { header: 'Environments', cell: (info) => environmentsText(info.getValue()) }),
  column.accessor('nodes', { header: 'Nodes', cell: (info) => nodesText(info.getValue().length) }),
  column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) })
])

/**
 * `/instances`: the database instances, a page at a time. Search, sort, page and every filter are the service's work and the page's state
 * (the table registers no feature that would do them here); any change but a page turn starts again from the first page. The filters are
 * the engine, the environment (every instance that serves it, alone or with others) and the datacenter of a node.
 * Always asked of the service (`network-only`), for the reason the registrars list is.
 */
export const InstancesPage = () => {
  const [search, setSearch] = useState('')
  const [engine, setEngine] = useState<EngineName | ''>('')
  const [environment, setEnvironment] = useState<EnvironmentName | ''>('')
  const [idDatacenter, setIdDatacenter] = useState('')
  const [sort, setSort] = useState(INITIAL_SORT)
  const [page, setPage] = useState(1)
  const datacenters = useDatacenterOptions()

  const [{ data, error }] = useQuery({
    query: DbInstancesDocument,
    variables: {
      search: search === '' ? null : search,
      sort,
      limit: PAGE_SIZE,
      offset: offsetOf(page),
      engine: engine === '' ? null : engine,
      environment: environment === '' ? null : environment,
      idDatacenter: idDatacenter === '' ? null : idDatacenter
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const instances = data?.dbInstances

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Instances</h1>
        <IconButton asChild variant="primary" label="New instance">
          <Link to="/instances/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <SearchBox
          label="Search instances"
          value={search}
          onSearch={(term) => {
            setSearch(term)
            setPage(1)
          }}
        />
        <SelectField
          label="Engine"
          value={engine}
          onChange={(event) => {
            setEngine(engineOf(event.target.value))
            setPage(1)
          }}
        >
          <option value="">All engines</option>
          {ENGINES.map((name) => (
            <option key={name} value={name}>
              {ENGINE_LABEL[name]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Environment"
          value={environment}
          onChange={(event) => {
            setEnvironment(environmentOf(event.target.value))
            setPage(1)
          }}
        >
          <option value="">All environments</option>
          {ENVIRONMENTS.map((name) => (
            <option key={name} value={name}>
              {ENVIRONMENT_LABEL[name]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Datacenter"
          value={idDatacenter}
          onChange={(event) => {
            setIdDatacenter(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All datacenters</option>
          {datacenters.page?.options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      {datacenters.failed ? <FormError message={DATACENTERS_FILTER_UNAVAILABLE} /> : null}

      {error === undefined ? null : <FormError message={INSTANCES_LOAD_UNAVAILABLE} />}

      {instances === undefined && error === undefined ? <Loading label="Loading the instances…" /> : null}

      {instances === undefined ? null : (
        <>
          <DataTable
            label="Instances"
            columns={columns}
            rows={instances.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={(field) => {
              setSort(toggleSort(sort, field))
              setPage(1)
            }}
          />
          {instances.items.length === 0 ? <p className="text-sm text-ink-muted">No instances found.</p> : null}
          <Pagination page={page} shown={instances.items.length} total={instances.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
