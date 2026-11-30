import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ServerOptionsDocument } from '@/api/operations/adminResource/serverOptions'
import type { OptionsQuery } from '@/domains/options'

/** A server as a person tells it from another of the same name: with its datacenter's. */
export const serverLabel = ({ name, datacenterName }: { readonly name: string; readonly datacenterName: string }): string =>
  `${name} (${datacenterName})`

/** The servers a service can run on. Always from the service (`network-only`), as every picker. */
export const useServerOptions = (): OptionsQuery => {
  const [{ data, error }] = useQuery({
    query: ServerOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const servers = data?.servers

  return {
    page:
      servers === undefined
        ? undefined
        : { options: servers.items.map((item) => ({ id: item.id, label: serverLabel(item) })), total: servers.total },
    failed: error !== undefined
  }
}
