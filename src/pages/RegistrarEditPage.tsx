import { getRouteApi, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { RegistrarDocument } from '@/api/operations/adminResource/registrar'
import { UpdateRegistrarDocument } from '@/api/operations/adminResource/updateRegistrar'
import { RegistrarForm } from '@/components/registrars/RegistrarForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import type { IconChange } from '@/registrars/iconChange'
import { iconVariables } from '@/registrars/iconChange'
import { registrarLoadFailure, registrarSaveFailure } from '@/registrars/messages'
import type { RegistrarFormValues } from '@/registrars/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/settings/registrars/$id/edit')

/**
 * `/settings/registrars/$id/edit`: one registrar, in the form. The form is built once the registrar has been read, because it starts from what
 * is saved; a row that is gone (`NOT_FOUND`) says so and offers no form.
 *
 * The query always asks the service (`network-only`): an edit form that started from a cached copy of what another tab has changed
 * since would save the old values over the new ones.
 */
export const RegistrarEditPage = () => {
  const { id } = route.useParams()
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: RegistrarDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async (values: RegistrarFormValues, icon: IconChange): Promise<string | null> => {
    const result = await client
      .mutation(UpdateRegistrarDocument, { id, input: { ...values, ...iconVariables(icon) } }, CTX_ADMIN_RESOURCE)
      .toPromise()

    if (result.data?.updateRegistrar === undefined) return registrarSaveFailure(result.error)

    await router.navigate({ to: '/settings/registrars' })
    return null
  }

  const registrar = data?.registrar

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit registrar</h1>
      {registrar === undefined ? (
        error === undefined ? (
          <Loading label="Loading the registrar…" />
        ) : (
          <ContentError message={registrarLoadFailure(error)} cause={error} />
        )
      ) : (
        <RegistrarForm
          initial={{ name: registrar.name, websiteUrl: registrar.websiteUrl ?? '', iconDataUrl: registrar.iconDataUrl ?? null }}
          submitLabel="Save registrar"
          onSave={save}
        />
      )}
    </div>
  )
}
