import type { DbInstanceFilter, DbInstanceSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'

import { columnHelper } from '@/components/ui/DataTable'
import type { EnvironmentName } from '@/domains/environment'
import { ENVIRONMENT_LABEL, ENVIRONMENTS } from '@/domains/environment'
import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_LABEL, ENGINES, TOPOLOGIES, TOPOLOGY_FILTER_LABEL, topologyLabel } from '@/instances/engines'
import { datacentersOf, environmentsText, nodesText } from '@/instances/labels'
import { dayOf } from '@/lib/format'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, NUMBER_FILTER, TEXT_FILTER } from '@/lists/filters'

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
export const INSTANCE_SORT_FIELDS: Readonly<Partial<Record<string, DbInstanceSortField>>> = {
  name: 'NAME',
  engine: 'ENGINE',
  topology: 'TOPOLOGY',
  datacenter: 'DATACENTERS',
  environments: 'ENVIRONMENTS',
  nodes: 'NODE_COUNT',
  createdAt: 'CREATED_AT'
}

/** How each column filters instances, by column id. `datacenter` is any node's, `environments` any instance that serves it. */
export const INSTANCE_FILTERS: ListFilters<DbInstanceFilter> = {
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

/** The columns of a table of instances: those of the list, and of the instances of one datacenter. */
export const instanceColumns = column.columns([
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
      <span className="block min-w-24 wrap-anywhere @3xl:min-w-32">
        {datacentersOf(info.row.original.nodes).map(({ idDatacenter, datacenterName }, position) => (
          <Fragment key={idDatacenter}>
            {position > 0 ? ', ' : null}
            <Link to="/datacenters/$id" params={{ id: idDatacenter }} className="text-brand underline">
              {datacenterName}
            </Link>
          </Fragment>
        ))}
      </span>
    )
  }),
  column.accessor('environments', { header: 'Environments', cell: (info) => environmentsText(info.getValue()) }),
  column.accessor('nodes', { header: 'Nodes', cell: (info) => nodesText(info.getValue().length) }),
  column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) })
])
