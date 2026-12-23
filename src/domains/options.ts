import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientOptionsDocument } from '@/api/operations/adminResource/clientOptions'
import { RegistrarOptionsDocument } from '@/api/operations/adminResource/registrarOptions'
import { SshIdentityOptionsDocument } from '@/api/operations/adminResource/sshIdentityOptions'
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

/** The search variable of a picker's query: none for an empty text. */
const searching = (search: string): { search?: string } => (search === '' ? {} : { search })

/**
 * The registrars, by name, those that match `search` when there is one, asked only while `paused` is off. Always from the service
 * (`network-only`): a picker that listed a registrar deleted since would offer a name that is gone.
 */
export const useRegistrarOptions = (search: string, paused: boolean): OptionsQuery => {
  const [{ data, error, fetching }] = useQuery({
    query: RegistrarOptionsDocument,
    variables: searching(search),
    pause: paused,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const registrars = data?.registrars

  return {
    page:
      registrars === undefined || fetching
        ? undefined
        : { options: registrars.items.map((item) => ({ id: item.id, label: item.name })), total: registrars.total },
    // urql keeps the last error while it asks again.
    failed: error !== undefined && !fetching
  }
}

/** The clients, by legal name, archived ones only when `includeArchived`; `search` and `paused` as for the registrars. */
export const useClientOptions = (includeArchived: boolean, search: string, paused: boolean): OptionsQuery => {
  const [{ data, error, fetching }] = useQuery({
    query: ClientOptionsDocument,
    variables: { includeArchived, ...searching(search) },
    pause: paused,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const clients = data?.clients

  return {
    page:
      clients === undefined || fetching
        ? undefined
        : { options: clients.items.map((item) => ({ id: item.id, label: item.legalName })), total: clients.total },
    // urql keeps the last error while it asks again.
    failed: error !== undefined && !fetching
  }
}

/** A page of identities without the ones in `linked`, which are not counted either. */
const withoutLinked = (
  { items, total }: { items: readonly Option[]; total: number },
  linked: readonly string[]
): OptionsPage => {
  const options = items.filter(({ id }) => !linked.includes(id)).map(({ id, label }) => ({ id, label }))

  return { options, total: total - (items.length - options.length) }
}

/** The shared SSH identities, by label, those in `linked` left out; `search` and `paused` as for the registrars. */
export const useSshIdentityOptions = (linked: readonly string[], search: string, paused: boolean): OptionsQuery => {
  const [{ data, error, fetching }] = useQuery({
    query: SshIdentityOptionsDocument,
    variables: searching(search),
    pause: paused,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const identities = data?.sshIdentities

  return {
    page: identities === undefined || fetching ? undefined : withoutLinked(identities, linked),
    // urql keeps the last error while it asks again.
    failed: error !== undefined && !fetching
  }
}

/**
 * A filter's entries: `all`, the entry that narrows nothing, comes first while nothing is typed, so that a chosen filter can be taken
 * off again.
 */
export const withAll = ({ page, failed }: OptionsQuery, search: string, all: Option): OptionsQuery => ({
  page: page === undefined || search !== '' ? page : { options: [all, ...page.options], total: page.total + 1 },
  failed
})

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
