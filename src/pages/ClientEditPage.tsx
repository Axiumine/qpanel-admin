import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientDocument } from '@/api/operations/adminResource/client'
import { UpdateClientDocument } from '@/api/operations/adminResource/updateClient'
import { clientToFormInput } from '@/clients/form'
import { clientLoadFailure, clientSaveFailure } from '@/clients/messages'
import type { ClientFormValues } from '@/clients/schemas'
import { ClientForm } from '@/components/clients/ClientForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'

/** The route of this page, for its params. */
const route = getRouteApi('/app/clients/$id/edit')

/**
 * `/clients/$id/edit`: one client, in the form. The form is built once the client has been read, because it starts from what is saved;
 * a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`), for the reason the registrar
 * form is: a form that started from a stale copy would save the old values over the new ones.
 */
export const ClientEditPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const detailParams = { id }
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: ClientDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async (input: ClientFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateClientDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateClient === undefined) return clientSaveFailure(result.error)

    await router.navigate({ to: '/clients/$id', params: detailParams })
    return null
  }

  const saved = data?.client

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit client</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the client…" />
        ) : (
          <ContentError message={clientLoadFailure(error)} cause={error} />
        )
      ) : (
        <ClientForm
          initial={clientToFormInput(saved)}
          submitLabel="Save client"
          cancel={
            <Link to="/clients/$id" params={detailParams}>
              <IconX />
            </Link>
          }
          onSave={save}
        />
      )}
    </div>
  )
}
