import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterOptionsDocument } from '@/api/operations/adminResource/datacenterOptions'
import type { Option, OptionsPage, OptionsQuery } from '@/domains/options'

/** The datacenters, by name. Always from the service (`network-only`): a picker that listed a datacenter deleted since would offer a name that is gone. */
export const useDatacenterOptions = (): OptionsQuery => {
  const [{ data, error }] = useQuery({
    query: DatacenterOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const datacenters = data?.datacenters

  return {
    page:
      datacenters === undefined
        ? undefined
        : { options: datacenters.items.map((item) => ({ id: item.id, label: item.name })), total: datacenters.total },
    failed: error !== undefined
  }
}

/**
 * The entries of a page with the saved ones among them, first and once each: the datacenter a saved node already names is offered even
 * when it is not in the page (a name past the first 100), so that the form starts on what is saved.
 */
export const withSaved = (page: OptionsPage, saved: readonly Option[]): readonly Option[] => {
  const listed = new Set(page.options.map((option) => option.id))
  const missing = new Map(saved.filter((option) => !listed.has(option.id)).map((option) => [option.id, option]))

  return [...missing.values(), ...page.options]
}
