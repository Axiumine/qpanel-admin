import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientOptionsDocument } from '@/api/operations/adminResource/clientOptions'
import { RegistrarOptionsDocument } from '@/api/operations/adminResource/registrarOptions'
import { formatNumber } from '@/lib/format'

/** One entry of a picker: what is saved (the id) and what the admin reads. */
export interface Option {
  readonly id: string
  readonly label: string
}

/** The entries a picker lists, and how many exist in all: a picker lists at most 100. */
export interface OptionsPage {
  readonly options: readonly Option[]
  readonly total: number
}

/** What a picker's query is doing: no `page` yet, the page, or `failed`. */
export interface OptionsQuery {
  readonly page: OptionsPage | undefined
  readonly failed: boolean
}

/** The registrars, by name. Always from the service (`network-only`): a picker that listed a registrar deleted since would offer a name that is gone. */
export const useRegistrarOptions = (): OptionsQuery => {
  const [{ data, error }] = useQuery({
    query: RegistrarOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const registrars = data?.registrars

  return {
    page:
      registrars === undefined
        ? undefined
        : { options: registrars.items.map((item) => ({ id: item.id, label: item.name })), total: registrars.total },
    failed: error !== undefined
  }
}

/** The clients, by legal name, archived ones only when `includeArchived`. Always from the service, for the reason above. */
export const useClientOptions = (includeArchived: boolean): OptionsQuery => {
  const [{ data, error }] = useQuery({
    query: ClientOptionsDocument,
    variables: { includeArchived },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const clients = data?.clients

  return {
    page:
      clients === undefined
        ? undefined
        : { options: clients.items.map((item) => ({ id: item.id, label: item.legalName })), total: clients.total },
    failed: error !== undefined
  }
}

/**
 * The entries of a page with `current` among them, first: the registrar or the holder a saved domain already has is offered even when
 * it is not in the page (an archived client, a name past the first 100), so that the form starts on what is saved.
 */
export const withCurrent = (page: OptionsPage, current: Option | undefined): readonly Option[] =>
  current === undefined || page.options.some((option) => option.id === current.id) ? page.options : [current, ...page.options]

/** The sentence under a picker whose page is not all there is, or `undefined`. */
export const moreThanListed = (page: OptionsPage): string | undefined =>
  page.total > page.options.length
    ? `Only the first ${formatNumber(page.options.length)} of ${formatNumber(page.total)} are listed.`
    : undefined
