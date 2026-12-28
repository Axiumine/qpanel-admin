import { Link, useRouter } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateLanDomainDocument } from '@/api/operations/adminResource/createLanDomain'
import { LanDomainForm } from '@/components/domains/LanDomainForm'
import { IconX } from '@/components/ui/icons'
import { EMPTY_LAN_DOMAIN } from '@/domains/form'
import { domainSaveFailure } from '@/domains/messages'
import type { LanDomainFormValues } from '@/domains/schemas'
import { focusFirstField } from '@/lib/focusFirstField'

/**
 * `/domains/lan/new`: the form of a new LAN website. A website that is saved opens its own page, where its subdomains are added. A
 * name a domain or a website already has is `CONFLICT`, and the form says so.
 */
export const LanDomainCreatePage = () => {
  const client = useClient()
  const router = useRouter()

  const save = async (input: LanDomainFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateLanDomainDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createLanDomain === undefined) return domainSaveFailure(result.error)

    await router.navigate({ to: '/domains/$id', params: { id: result.data.createLanDomain.id } })
    return null
  }

  return (
    <div ref={focusFirstField} className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New LAN website</h1>
      <LanDomainForm
        initial={EMPTY_LAN_DOMAIN}
        submitLabel="Save new LAN website"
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
