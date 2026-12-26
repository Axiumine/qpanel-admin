import { Link, useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateDbInstanceDocument } from '@/api/operations/adminResource/createDbInstance'
import { InstanceForm } from '@/components/instances/InstanceForm'
import { IconX } from '@/components/ui/icons'
import { EMPTY_INSTANCE } from '@/instances/form'
import { instanceSaveFailure } from '@/instances/messages'
import type { InstanceFormValues } from '@/instances/schemas'
import { focusFirstField } from '@/lib/focusFirstField'

/**
 * `/instances/new`: the form of a new instance. An instance that is saved opens its own page, where its management accounts are added.
 * A name another instance has is `CONFLICT`: a toast says so, and the name field.
 */
export const InstanceCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: InstanceFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateDbInstanceDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createDbInstance === undefined) return instanceSaveFailure(result.error)

    await router.navigate({ to: '/instances/$id', params: { id: result.data.createDbInstance.id } })
    return null
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New instance</h1>
      <InstanceForm
        ref={focusFirstField}
        initial={EMPTY_INSTANCE}
        engineLocked={false}
        submitLabel="Save new instance"
        cancel={
          <Link to="/instances">
            <IconX />
          </Link>
        }
        onSave={save}
      />
    </div>
  )
}
