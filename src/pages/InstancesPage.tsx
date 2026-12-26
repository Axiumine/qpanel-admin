import type { DbInstanceSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { INSTANCE_FILTERS, INSTANCE_SORT_FIELDS, instanceColumns } from '@/components/instances/instanceColumns'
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
import type { EngineName } from '@/instances/engines'
import { ENGINE_LABEL, engineOf, ENGINES } from '@/instances/engines'
import { DATACENTERS_FILTER_UNAVAILABLE, INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'
import { toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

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

  const [{ data, error, fetching }, reexecute] = useQuery({
    query: DbInstancesDocument,
    variables: {
      search: search === '' ? null : search,
      filter: toFilterInput(INSTANCE_FILTERS, applied),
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
          busy={fetching}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {instances === undefined && error === undefined ? <Loading label="Loading the instances…" /> : null}

      <PagedTable
        label="Instances"
        columns={instanceColumns}
        list={instances}
        sort={sort}
        sortFields={INSTANCE_SORT_FIELDS}
        onSort={onSort}
        filters={INSTANCE_FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No instances found."
      />
    </div>
  )
}
