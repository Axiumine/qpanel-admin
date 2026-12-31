import type { ServerSortField } from '@gql/adminResource/graphql'
import { getRouteApi } from '@tanstack/react-router'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderDocument } from '@/api/operations/adminResource/datacenterProvider'
import { ProviderServersDocument } from '@/api/operations/adminResource/providerServers'
import { DatacenterInstances } from '@/components/instances/DatacenterInstances'
import { type ServerEditor, ServerTable } from '@/components/servers/ServerTable'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { providerLoadFailure } from '@/datacenters/providerMessages'
import { useOneEditor } from '@/lib/useOneEditor'
import { toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'
import { SERVER_FILTERS } from '@/servers/list'

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenter-providers/$id/servers')

/**
 * `/datacenter-providers/$id/servers`: the servers of every datacenter of one provider, in the table of a datacenter's page
 * (`ServerTable`, with the datacenter of each), and under it the database instances with a node in any of them. A server is edited and
 * deleted here, and added on its datacenter's page. Always asked of the service (`network-only`). A provider that is gone (`NOT_FOUND`)
 * says so and shows nothing else.
 */
export const DatacenterProviderServersPage = () => {
  const { id } = route.useParams()
  const paging = useSortedPaging<ServerSortField>()
  const [{ data: providerData, error: providerError }] = useQuery({
    query: DatacenterProviderDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const [{ data, error, fetching }, reexecute] = useQuery({
    query: ProviderServersDocument,
    variables: {
      idDatacenterProvider: id,
      filter: toFilterInput(SERVER_FILTERS, paging.applied),
      sort: [...paging.sort],
      limit: PAGE_SIZE,
      offset: offsetOf(paging.page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const editing = useOneEditor<ServerEditor>(reexecute)
  const provider = providerData?.datacenterProvider

  if (provider === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Servers</h1>
        {providerError === undefined ? (
          <Loading label="Loading the provider…" />
        ) : (
          <ContentError message={providerLoadFailure(providerError)} cause={providerError} />
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{`Servers of ${provider.name}`}</h1>

      <section aria-label="Servers" className="flex flex-col gap-4">
        <ServerTable
          list={data?.servers}
          error={error}
          fetching={fetching}
          reread={reexecute}
          paging={paging}
          editing={editing}
          withDatacenter
        />
      </section>

      <DatacenterInstances idDatacenterProvider={id} />
    </div>
  )
}
