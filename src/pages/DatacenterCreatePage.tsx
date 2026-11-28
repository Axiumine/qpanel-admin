import { useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateDatacenterDocument } from '@/api/operations/adminResource/createDatacenter'
import { DatacenterForm } from '@/components/datacenters/DatacenterForm'
import { EMPTY_DATACENTER } from '@/datacenters/form'
import { datacenterSaveFailure } from '@/datacenters/messages'
import type { DatacenterFormValues } from '@/datacenters/schemas'

/** `/datacenters/new`: the form of a new datacenter. A datacenter that is saved sends the admin back to the list. A name another one has is `CONFLICT`. */
export const DatacenterCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: DatacenterFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateDatacenterDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createDatacenter === undefined) return datacenterSaveFailure(result.error)

    await router.navigate({ to: '/datacenters' })
    return null
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New datacenter</h1>
      <DatacenterForm initial={EMPTY_DATACENTER} submitLabel="Create datacenter" onSave={save} />
    </div>
  )
}
