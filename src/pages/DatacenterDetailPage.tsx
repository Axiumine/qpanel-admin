import { getRouteApi, Link } from '@tanstack/react-router'
import { Fragment, lazy, type ReactNode, Suspense } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { DatacenterSiteMap } from '@/components/datacenters/DatacenterSiteMap'
import { DatacenterInstances } from '@/components/instances/DatacenterInstances'
import { DatacenterServers } from '@/components/servers/DatacenterServers'
import { DetailsSection } from '@/components/ui/Details'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconName } from '@/components/ui/IconName'
import { IconPen } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { RecordDates } from '@/components/ui/RecordDates'
import { datacenterLoadFailure } from '@/datacenters/messages'
import { useProviderLooks } from '@/datacenters/useProviderLogos'
import { EMPTY_CELL } from '@/lib/format'

/** Loaded when first shown, with the borders of the world it tells a country from. */
const CountryFlag = lazy(async () => ({ default: (await import('@/components/datacenters/CountryFlag')).CountryFlag }))

/** The route of this page, for its params. */
const route = getRouteApi('/app/datacenters/$id')

/**
 * `/datacenters/$id`: one datacenter with every field (its GEO Region after the flag of the country, its point on a map at the side
 * of the card), the way to edit it, its servers (`DatacenterServers`: added, edited and
 * deleted here) and its database instances (`DatacenterInstances`). Always asked of the service (`network-only`). A row that is gone (`NOT_FOUND`) says so and shows nothing else.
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
  const lookOf = useProviderLooks()

  if (saved === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Datacenter</h1>
        {error === undefined ? (
          <Loading label="Loading the datacenter…" />
        ) : (
          <ContentError message={datacenterLoadFailure(error)} cause={error} />
        )}
      </div>
    )
  }

  const look = lookOf(saved.idDatacenterProvider)
  const place = saved.geoRegion
  const lines: readonly (readonly [string, ReactNode])[] = [
    [
      'Provider',
      saved.providerName == null ? (
        EMPTY_CELL
      ) : (
        <IconName key="provider" name={saved.providerName} iconDataUrl={look?.logoDataUrl} />
      )
    ],
    ['Region', saved.region ?? EMPTY_CELL],
    [
      'GEO Region',
      place ? (
        <span key="geo" className="flow-root">
          <Suspense fallback={null}>
            <CountryFlag latitude={place.latitude} longitude={place.longitude} />
          </Suspense>
          {place.name}
        </span>
      ) : (
        EMPTY_CELL
      )
    ],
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

      <DetailsSection
        title="Details"
        lines={lines}
        keepsLines
        aside={
          place ? (
            // Keyed by the datacenter shown: the map reads the view it opens at once.
            <DatacenterSiteMap
              key={saved.id}
              view={saved.mapView ?? null}
              location={{
                id: saved.id,
                name: saved.name,
                providerColor: look?.color ?? null,
                geoRegion: place
              }}
            />
          ) : null
        }
      />

      {/* An instance names the other datacenters it runs in, each a link to this same route: keyed, so that nothing typed or left open
      on one datacenter is carried to the next. */}
      <Fragment key={id}>
        <DatacenterServers idDatacenter={id} />
        <DatacenterInstances idDatacenter={id} />
      </Fragment>

      <RecordDates createdAt={saved.createdAt} updatedAt={saved.updatedAt} />
    </div>
  )
}
