import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderDocument } from '@/api/operations/adminResource/datacenterProvider'
import { UpdateDatacenterProviderDocument } from '@/api/operations/adminResource/updateDatacenterProvider'
import { DatacenterProviderForm, type DatacenterProviderSaveValues } from '@/components/datacenters/DatacenterProviderForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { providerLoadFailure, providerSaveFailure } from '@/datacenters/providerMessages'

/** The route of this page, for its params. */
const route = getRouteApi('/app/settings/datacenter-providers/$id/edit')

/**
 * `/settings/datacenter-providers/$id/edit`: one datacenter provider, in the form. The form is built once the provider has been
 * read; a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`).
 */
export const DatacenterProviderEditPage = () => {
  const { id } = route.useParams()
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: DatacenterProviderDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async (input: DatacenterProviderSaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateDatacenterProviderDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateDatacenterProvider === undefined) return providerSaveFailure(result.error)

    await router.navigate({ to: '/settings/datacenter-providers' })
    return null
  }

  const saved = data?.datacenterProvider

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit datacenter provider</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the datacenter provider…" />
        ) : (
          <ContentError message={providerLoadFailure(error)} cause={error} />
        )
      ) : (
        <DatacenterProviderForm
          initial={{
            name: saved.name,
            websiteUrl: saved.websiteUrl ?? '',
            username: saved.username ?? '',
            logoDataUrl: saved.logoDataUrl ?? null,
            color: saved.color ?? null
          }}
          secretId={saved.secretId ?? null}
          submitLabel="Save datacenter provider"
          onSave={save}
        />
      )}
    </div>
  )
}
