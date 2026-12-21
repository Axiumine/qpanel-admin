import { getRouteApi, Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { DatacenterServers } from '@/components/servers/DatacenterServers'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { datacenterLoadFailure } from '@/datacenters/messages'
import { dayOf, EMPTY_CELL } from '@/lib/format'

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenters/$id')

/**
 * `/datacenters/$id`: one datacenter with every field, the way to edit it, and its servers (`DatacenterServers`: added, edited and
 * deleted here). Always asked of the service (`network-only`). A row that is gone (`NOT_FOUND`) says so and shows nothing else.
 */
export const DatacenterDetailPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const editParams = { id }
  const [{ data, error }] = useQuery({
    query: DatacenterDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const saved = data?.datacenter

  if (saved === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Datacenter</h1>
        {error === undefined ? (
          <Loading label="Loading the datacenter…" />
        ) : (
          <FormError message={datacenterLoadFailure(error)} />
        )}
      </div>
    )
  }

  const lines: readonly (readonly [string, ReactNode])[] = [
    ['Provider', saved.provider ?? EMPTY_CELL],
    ['Region', saved.region ?? EMPTY_CELL],
    // A blank note is no note: a dash, which is not written in italic.
    ['Notes', saved.notes ? <NoteText key="notes">{saved.notes}</NoteText> : EMPTY_CELL]
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{saved.name}</h1>
        <IconButton asChild label="Edit datacenter">
          <Link to="/datacenters/$id/edit" params={editParams}>
            <IconPen />
          </Link>
        </IconButton>
      </div>

      <section aria-label="Details" className="rounded-box border border-line bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Details</h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {lines.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="text-sm break-words whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <DatacenterServers idDatacenter={id} />

      <p className="text-xs text-ink-muted">
        Created {dayOf(saved.createdAt)}. Last changed {dayOf(saved.updatedAt)}.
      </p>
    </div>
  )
}
