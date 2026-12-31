import type { DbInstanceSortField } from '@gql/adminResource/graphql'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { INSTANCE_FILTERS, INSTANCE_SORT_FIELDS, instanceColumns } from '@/components/instances/instanceColumns'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { PagedTable } from '@/components/ui/PagedTable'
import { INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'
import { toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'

/** Where the listed instances have a node: in one datacenter, or in any datacenter of one provider. */
type Hosting = { readonly idDatacenter: string } | { readonly idDatacenterProvider: string }

/**
 * The database instances of one datacenter, or of one provider: every instance with a node there, wherever its other nodes are. A table, a page at a time,
 * sorted and filtered by the service, with the columns of the instance list. Read only: an instance is added, edited and deleted on its
 * own pages. Always asked of the service (`network-only`).
 */
export const DatacenterInstances = (hosting: Hosting) => {
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<DbInstanceSortField>()
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: DbInstancesDocument,
    variables: {
      ...hosting,
      filter: toFilterInput(INSTANCE_FILTERS, applied),
      sort: [...sort],
      limit: PAGE_SIZE,
      offset: offsetOf(page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const instances = data?.dbInstances

  return (
    <section aria-label="Instances" className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Instances</h2>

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
        empty="No instances here yet."
      />
    </section>
  )
}
