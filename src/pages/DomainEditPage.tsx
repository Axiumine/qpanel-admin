import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DomainDocument } from '@/api/operations/adminResource/domain'
import { UpdateDomainDocument } from '@/api/operations/adminResource/updateDomain'
import { DomainForm } from '@/components/domains/DomainForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { domainToFormInput } from '@/domains/form'
import { domainLoadFailure, domainSaveFailure } from '@/domains/messages'
import type { DomainFormValues } from '@/domains/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/domains/$id/edit')

/**
 * `/domains/$id/edit`: one domain, in the form. The form is built once the domain has been read, because it starts from what is saved;
 * a row that is gone (`NOT_FOUND`) says so and offers no form. Always from the service (`network-only`), for the reason the client form
 * is: a form that started from a stale copy would save the old values over the new ones.
 */
export const DomainEditPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const detailParams = { id }
  const client = useClient()
  const router = useRouter()
  const [{ data, error }] = useQuery({
    query: DomainDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const save = async (input: DomainFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateDomainDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateDomain === undefined) return domainSaveFailure(result.error)

    await router.navigate({ to: '/domains/$id', params: detailParams })
    return null
  }

  const saved = data?.domain

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit domain</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the domain…" />
        ) : (
          <ContentError message={domainLoadFailure(error)} cause={error} />
        )
      ) : (
        <DomainForm
          initial={domainToFormInput(saved)}
          current={{
            registrar: { id: saved.idRegistrar, label: saved.registrarName },
            client: { id: saved.idClient, label: saved.clientName }
          }}
          submitLabel="Save domain"
          cancel={
            <Link to="/domains/$id" params={detailParams}>
              <IconX />
            </Link>
          }
          onSave={save}
        />
      )}
    </div>
  )
}
