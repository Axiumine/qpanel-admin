import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { UpdateDatacenterDocument } from '@/api/operations/adminResource/updateDatacenter'
import { DatacenterForm } from '@/components/datacenters/DatacenterForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { datacenterToFormInput } from '@/datacenters/form'
import { datacenterLoadFailure, datacenterSaveFailure } from '@/datacenters/messages'
import type { DatacenterFormValues } from '@/datacenters/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenters/$id/edit')

/**
 * `/datacenters/$id/edit`: one datacenter, in the form. The form is built once the datacenter has been read, because it starts from what
 * is saved; a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`): a form that started
 * from a cached copy would save the old values over what another tab has changed since. Saved or cancelled, it goes back to the
 * datacenter's page.
 */
export const DatacenterEditPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const detailParams = { id }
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

    await router.navigate({ to: '/datacenters/$id', params: detailParams })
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
          <ContentError message={datacenterLoadFailure(error)} cause={error} />
        )
      ) : (
        <DatacenterForm
          initial={datacenterToFormInput(saved)}
          currentProvider={
            saved.idDatacenterProvider == null ? null : { id: saved.idDatacenterProvider, name: saved.providerName as string }
          }
          submitLabel="Save datacenter"
          cancel={
            <Link to="/datacenters/$id" params={detailParams}>
              <IconX />
            </Link>
          }
          onSave={save}
        />
      )}
    </div>
  )
}
