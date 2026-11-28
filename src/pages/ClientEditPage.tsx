import { Link, useParams, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientDocument } from '@/api/operations/adminResource/client'
import { UpdateClientDocument } from '@/api/operations/adminResource/updateClient'
import { clientToFormInput } from '@/clients/form'
import { clientLoadFailure, clientSaveFailure } from '@/clients/messages'
import type { ClientFormValues } from '@/clients/schemas'
import { ClientForm } from '@/components/clients/ClientForm'
import { FormError } from '@/components/ui/FormError'
import { Loading } from '@/components/ui/Loading'

/**
 * `/clients/$id/edit`: one client, in the form. The form is built once the client has been read, because it starts from what is saved;
 * a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`), for the reason the registrar
 * form is: a form that started from a stale copy would save the old values over the new ones.
 */
export const ClientEditPage = () => {
  const { id } = useParams({ from: '/app/clients/$id/edit' })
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

    await router.navigate({ to: '/clients/$id', params: { id } })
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
          <FormError message={clientLoadFailure(error)} />
        )
      ) : (
        <ClientForm
          initial={clientToFormInput(saved)}
          submitLabel="Save client"
          cancel={
            <Link to="/clients/$id" params={{ id }}>
              Cancel
            </Link>
          }
          onSave={save}
        />
      )}
    </div>
  )
}
