import { Link, useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateClientDocument } from '@/api/operations/adminResource/createClient'
import { EMPTY_CLIENT } from '@/clients/form'
import { clientSaveFailure } from '@/clients/messages'
import type { ClientFormValues } from '@/clients/schemas'
import { ClientForm } from '@/components/clients/ClientForm'
import { IconX } from '@/components/ui/icons'
import { focusFirstField } from '@/lib/focusFirstField'

/** `/clients/new`: a new client. Saving opens the client, which is where its notes and its archive button are. */
export const ClientCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: ClientFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateClientDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const created = result.data?.createClient

    if (created === undefined) return clientSaveFailure(result.error)

    await router.navigate({ to: '/clients/$id', params: { id: created.id } })
    return null
  }

  return (
    <div ref={focusFirstField} className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New client</h1>
      <ClientForm
        initial={EMPTY_CLIENT}
        submitLabel="Save new client"
        cancel={
          <Link to="/clients">
            <IconX />
          </Link>
        }
        onSave={save}
      />
    </div>
  )
}
