import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstanceDocument } from '@/api/operations/adminResource/dbInstance'
import { UpdateDbInstanceDocument } from '@/api/operations/adminResource/updateDbInstance'
import { InstanceForm } from '@/components/instances/InstanceForm'
import { FormError } from '@/components/ui/FormError'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { instanceToFormInput } from '@/instances/form'
import { instanceLoadFailure, instanceSaveFailure } from '@/instances/messages'
import type { InstanceFormValues } from '@/instances/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/instances/$id/edit')

/**
 * `/instances/$id/edit`: one instance, in the form. The form is built once the instance has been read, because it starts from what is
 * saved; a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`): a form that started
 * from a stale copy would save the old values over the new ones.
 *
 * The engine is shown and not sent: an instance keeps its engine, and `DbInstanceUpdateInput` has no such field. Every other field is
 * sent, and `nodes` replaces the whole list.
 */
export const InstanceEditPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const detailParams = { id }
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: DbInstanceDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async ({ engine: _engine, ...input }: InstanceFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateDbInstanceDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateDbInstance === undefined) return instanceSaveFailure(result.error)

    await router.navigate({ to: '/instances/$id', params: detailParams })
    return null
  }

  const saved = data?.dbInstance

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit instance</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the instance…" />
        ) : (
          <FormError message={instanceLoadFailure(error)} />
        )
      ) : (
        <InstanceForm
          initial={instanceToFormInput(saved)}
          current={saved.nodes.map((node) => ({ id: node.idDatacenter, label: node.datacenterName }))}
          currentServers={saved.nodes.flatMap(({ idDatacenter, idServer, serverName }) =>
            idServer && serverName ? [{ idDatacenter, id: idServer, label: serverName }] : []
          )}
          databases={saved.appDatabases.map((database) => database.name)}
          engineLocked
          submitLabel="Save instance"
          cancel={
            <Link to="/instances/$id" params={detailParams}>
              <IconX />
            </Link>
          }
          onSave={save}
        />
      )}
    </div>
  )
}
