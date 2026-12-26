import { useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateDatacenterProviderDocument } from '@/api/operations/adminResource/createDatacenterProvider'
import { DatacenterProviderForm, type DatacenterProviderSaveValues } from '@/components/datacenters/DatacenterProviderForm'
import { providerSaveFailure } from '@/datacenters/providerMessages'
import { focusFirstField } from '@/lib/focusFirstField'

const NEW_PROVIDER = { name: '', websiteUrl: '', username: '', logoDataUrl: null, color: null } as const

/** `/settings/datacenter-providers/new`: a new datacenter provider. Saving goes back to the list. */
export const DatacenterProviderCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: DatacenterProviderSaveValues): Promise<string | null> => {
    const result = await client.mutation(CreateDatacenterProviderDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createDatacenterProvider === undefined) return providerSaveFailure(result.error)

    await router.navigate({ to: '/settings/datacenter-providers' })
    return null
  }

  return (
    <div ref={focusFirstField} className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New datacenter provider</h1>
      <DatacenterProviderForm
        initial={NEW_PROVIDER}
        hasPassword={false}
        submitLabel="Save new datacenter provider"
        onSave={save}
      />
    </div>
  )
}
