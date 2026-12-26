import type { DbInstanceFilter, DbInstanceSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { columnHelper } from '@/components/ui/DataTable'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { SearchBox } from '@/components/ui/SearchBox'
import { SelectField } from '@/components/ui/SelectField'
import { useDatacenterOptions } from '@/datacenters/options'
import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL, environmentOf, ENVIRONMENTS } from '@/domains/environment'
import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_LABEL, engineOf, ENGINES, TOPOLOGIES, TOPOLOGY_FILTER_LABEL, topologyLabel } from '@/instances/engines'
import { datacentersText, environmentsText, nodesText } from '@/instances/labels'
import { DATACENTERS_FILTER_UNAVAILABLE, INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'
import { dayOf } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, NUMBER_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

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

/** What each column sorts instances by, by column id. */
const SORT_FIELDS: Readonly<Partial<Record<string, DbInstanceSortField>>> = {
  name: 'NAME',
  engine: 'ENGINE',
  topology: 'TOPOLOGY',
  datacenter: 'DATACENTERS',
  environments: 'ENVIRONMENTS',
  nodes: 'NODE_COUNT',
  createdAt: 'CREATED_AT'
}

/** How each column filters instances, by column id. `datacenter` is any node's, `environments` any instance that serves it. */
const FILTERS: ListFilters<DbInstanceFilter> = {
  name: { ...TEXT_FILTER, field: 'name' },
  engine: { kind: 'choice', field: 'engine', options: ENGINES.map((name) => ({ value: name, label: ENGINE_LABEL[name] })) },
  topology: {
    kind: 'choice',
    field: 'topology',
    options: TOPOLOGIES.map((name) => ({ value: name, label: TOPOLOGY_FILTER_LABEL[name] }))
  },
  datacenter: { ...TEXT_FILTER, field: 'datacenter' },
  environments: {
    kind: 'choice',
    field: 'environment',
    options: ENVIRONMENTS.map((name) => ({ value: name, label: ENVIRONMENT_LABEL[name] }))
  },
  nodes: { ...NUMBER_FILTER, field: 'nodeCount' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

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
    cell: (info) => (
      <span className="block min-w-24 wrap-anywhere @3xl:min-w-32">{datacentersText(info.row.original.nodes)}</span>
    )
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
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DbInstanceSortField>()
  const datacenters = useDatacenterOptions()

  const [{ data, error }, reexecute] = useQuery({
    query: DbInstancesDocument,
    variables: {
      search: search === '' ? null : search,
      filter: toFilterInput(FILTERS, applied),
      sort: [...sort],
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

      {datacenters.failed ? <ErrorToast message={DATACENTERS_FILTER_UNAVAILABLE} /> : null}

      {error === undefined ? null : (
        <LoadFailure
          message={INSTANCES_LOAD_UNAVAILABLE}
          cause={error}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {instances === undefined && error === undefined ? <Loading label="Loading the instances…" /> : null}

      <PagedTable
        label="Instances"
        columns={columns}
        list={instances}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No instances found."
      />
    </div>
  )
}
