import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { UpdateDatacenterDocument } from '@/api/operations/adminResource/updateDatacenter'
import { DatacenterForm } from '@/components/datacenters/DatacenterForm'
import { DatacenterServers } from '@/components/servers/DatacenterServers'
import { FormError } from '@/components/ui/FormError'
import { Loading } from '@/components/ui/Loading'
import { datacenterToFormInput } from '@/datacenters/form'
import { datacenterLoadFailure, datacenterSaveFailure } from '@/datacenters/messages'
import type { DatacenterFormValues } from '@/datacenters/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenters/$id/edit')

/**
 * `/datacenters/$id/edit`: one datacenter, in the form, and its servers under it. The form is built once the datacenter has been read, because it starts from what
 * is saved; a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`): a form that started
 * from a cached copy would save the old values over what another tab has changed since.
 */
export const DatacenterEditPage = () => {
  const { id } = route.useParams()
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: DatacenterDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async (input: DatacenterFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateDatacenterDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateDatacenter === undefined) return datacenterSaveFailure(result.error)

    await router.navigate({ to: '/datacenters' })
    return null
  }

  const saved = data?.datacenter

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit datacenter</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the datacenter…" />
        ) : (
          <FormError message={datacenterLoadFailure(error)} />
        )
      ) : (
        <>
          <DatacenterForm initial={datacenterToFormInput(saved)} submitLabel="Save datacenter" onSave={save} />
          <DatacenterServers idDatacenter={id} />
        </>
      )}
    </div>
  )
}
