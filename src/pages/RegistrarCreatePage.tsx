import { useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateRegistrarDocument } from '@/api/operations/adminResource/createRegistrar'
import { RegistrarForm } from '@/components/registrars/RegistrarForm'
import { focusFirstField } from '@/lib/focusFirstField'
import type { IconChange } from '@/registrars/iconChange'
import { iconVariables } from '@/registrars/iconChange'
import { registrarSaveFailure } from '@/registrars/messages'
import type { RegistrarFormValues } from '@/registrars/schemas'

const NEW_REGISTRAR = { name: '', websiteUrl: '', iconDataUrl: null } as const

/** `/settings/registrars/new`: a new registrar. Saving goes back to the list. */
export const RegistrarCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (values: RegistrarFormValues, icon: IconChange): Promise<string | null> => {
    const result = await client
      .mutation(CreateRegistrarDocument, { input: { ...values, ...iconVariables(icon) } }, CTX_ADMIN_RESOURCE)
      .toPromise()

    if (result.data?.createRegistrar === undefined) return registrarSaveFailure(result.error)

    await router.navigate({ to: '/settings/registrars' })
    return null
  }

  return (
    <div ref={focusFirstField} className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New registrar</h1>
      <RegistrarForm initial={NEW_REGISTRAR} submitLabel="Save new registrar" onSave={save} />
    </div>
  )
}
