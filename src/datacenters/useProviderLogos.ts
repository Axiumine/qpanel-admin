import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderLogosDocument } from '@/api/operations/adminResource/datacenterProviderLogos'

/** The logo of a datacenter's provider, by the provider's id: `undefined` for no provider, and until the logos are read. */
export type ProviderLogo = (idDatacenterProvider: string | null | undefined) => string | null | undefined

/** A logo is an ornament: nothing waits for it, and logos that cannot be read leave the names as they are. */
export const useProviderLogos = (): ProviderLogo => {
  const [{ data }] = useQuery({
    query: DatacenterProviderLogosDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const logos = new Map(data?.datacenterProviders.items.map((item) => [item.id, item.logoDataUrl]))

  return (idDatacenterProvider) => logos.get(idDatacenterProvider as string)
}
