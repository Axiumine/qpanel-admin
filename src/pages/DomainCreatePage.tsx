import { Link, useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateDomainDocument } from '@/api/operations/adminResource/createDomain'
import { DomainForm } from '@/components/domains/DomainForm'
import { IconX } from '@/components/ui/icons'
import { EMPTY_DOMAIN } from '@/domains/form'
import { domainSaveFailure } from '@/domains/messages'
import type { DomainFormValues } from '@/domains/schemas'
import { focusFirstField } from '@/lib/focusFirstField'

/**
 * `/domains/new`: the form of a new domain. A domain that is saved opens its own page, where its subdomains are added. A name another
 * domain has is `CONFLICT`, and the form says so.
 */
export const DomainCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: DomainFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateDomainDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createDomain === undefined) return domainSaveFailure(result.error)

    await router.navigate({ to: '/domains/$id', params: { id: result.data.createDomain.id } })
    return null
  }

  return (
    <div ref={focusFirstField} className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New domain</h1>
      <DomainForm
        initial={EMPTY_DOMAIN}
        submitLabel="Save new domain"
        cancel={
          <Link to="/domains">
            <IconX />
          </Link>
        }
        onSave={save}
      />
    </div>
  )
}
