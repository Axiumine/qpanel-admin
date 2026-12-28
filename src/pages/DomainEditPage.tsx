import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DomainDocument } from '@/api/operations/adminResource/domain'
import { UpdateDomainDocument } from '@/api/operations/adminResource/updateDomain'
import { UpdateLanDomainDocument } from '@/api/operations/adminResource/updateLanDomain'
import { DomainForm } from '@/components/domains/DomainForm'
import { LanDomainForm } from '@/components/domains/LanDomainForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { domainToFormInput, lanDomainToFormInput } from '@/domains/form'
import { asPublic } from '@/domains/kind'
import { domainLoadFailure, domainSaveFailure } from '@/domains/messages'
import type { DomainFormValues, LanDomainFormValues } from '@/domains/schemas'

/** The route of this page, for its params. */
const route = getRouteApi('/app/domains/$id/edit')

/**
 * `/domains/$id/edit`: one domain, in the form of its kind (a public domain's, or a LAN website's). The form is built once the domain has been read, because it starts from what is saved;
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

  const saveWebsite = async (input: LanDomainFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateLanDomainDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateLanDomain === undefined) return domainSaveFailure(result.error)

    await router.navigate({ to: '/domains/$id', params: detailParams })
    return null
  }

  const saved = data?.domain
  const website = saved?.kind === 'LAN'
  const cancel = (
    <Link to="/domains/$id" params={detailParams}>
      <IconX />
    </Link>
  )
  /** The form a saved row fills: the holder it has, and the registrar, are offered in its pickers before anything is searched. */
  const formOf = (row: NonNullable<typeof saved>) => {
    if (website) {
      const holder = row.idClient ? { id: row.idClient, label: String(row.clientName) } : undefined

      return (
        <LanDomainForm
          initial={lanDomainToFormInput(row)}
          current={holder}
          submitLabel="Save LAN website"
          cancel={cancel}
          onSave={saveWebsite}
        />
      )
    }

    const domain = asPublic(row)

    return (
      <DomainForm
        initial={domainToFormInput(domain)}
        current={{
          registrar: { id: domain.idRegistrar, label: domain.registrarName },
          client: { id: domain.idClient, label: domain.clientName }
        }}
        submitLabel="Save domain"
        cancel={cancel}
        onSave={save}
      />
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{website ? 'Edit LAN website' : 'Edit domain'}</h1>
      {saved === undefined ? (
        error === undefined ? (
          <Loading label="Loading the domain…" />
        ) : (
          <ContentError message={domainLoadFailure(error)} cause={error} />
        )
      ) : (
        formOf(saved)
      )}
    </div>
  )
}
