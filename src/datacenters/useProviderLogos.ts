import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderLogosDocument } from '@/api/operations/adminResource/datacenterProviderLogos'

/** What tells a datacenter provider apart on screen: its logo and its colour on a map. */
export interface ProviderLook {
  readonly logoDataUrl?: string | null | undefined
  readonly color?: string | null | undefined
}

/** The look of a datacenter's provider, by the provider's id: `undefined` for no provider, and until the providers are read. */
export type ProviderLooks = (idDatacenterProvider: string | null | undefined) => ProviderLook | undefined

/** The logo of a datacenter's provider, by the provider's id: `undefined` for no provider, and until the logos are read. */
export type ProviderLogo = (idDatacenterProvider: string | null | undefined) => string | null | undefined

/** A logo and a colour are ornaments: nothing waits for them, and providers that cannot be read leave the names as they are. */
export const useProviderLooks = (): ProviderLooks => {
  const [{ data }] = useQuery({
    query: DatacenterProviderLogosDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const looks = new Map<string, ProviderLook>(data?.datacenterProviders.items.map((item) => [item.id, item]))

  return (idDatacenterProvider) => looks.get(idDatacenterProvider as string)
}

/** The logos alone, for a page with no map of its own. */
export const useProviderLogos = (): ProviderLogo => {
  const lookOf = useProviderLooks()

  return (idDatacenterProvider) => lookOf(idDatacenterProvider)?.logoDataUrl
}
