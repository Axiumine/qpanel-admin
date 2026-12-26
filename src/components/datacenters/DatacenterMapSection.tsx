import { useNavigate } from '@tanstack/react-router'
import type { CombinedError } from '@urql/core'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SaveDatacenterMapViewDocument } from '@/api/operations/adminResource/saveDatacenterMapView'
import { DatacenterMap, type MapLocation } from '@/components/datacenters/DatacenterMap'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import type { MapView } from '@/datacenters/mapView'
import { DATACENTER_MAP_UNAVAILABLE, MAP_VIEW_SAVE_UNAVAILABLE } from '@/datacenters/messages'
import { useToasts } from '@/lib/toasts'

export interface DatacenterMapSectionProps {
  /** What the service answered, or `undefined` until it does. */
  map: { readonly view?: MapView | null; readonly locations: readonly MapLocation[] } | undefined
  error: CombinedError | undefined
  /** The map is being asked. */
  busy: boolean
  onRetry: () => void
}

/** The map under the datacenters' table: it keeps where the admin leaves it, and opens a datacenter from its marker. */
export const DatacenterMapSection = ({ map, error, busy, onRetry }: DatacenterMapSectionProps) => {
  const client = useClient()
  const navigate = useNavigate()
  const toasts = useToasts()

  const save = async (view: MapView) => {
    const result = await client.mutation(SaveDatacenterMapViewDocument, { view }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.saveDatacenterMapView !== true) {
      toasts.show({ message: MAP_VIEW_SAVE_UNAVAILABLE, tone: 'error', channel: 'datacenter-map' })
    }
  }

  return (
    <section aria-label="Map" className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">Map</h2>
      {error === undefined ? null : (
        <LoadFailure message={DATACENTER_MAP_UNAVAILABLE} cause={error} busy={busy} onRetry={onRetry} />
      )}
      {map === undefined ? (
        error === undefined ? (
          <Loading label="Loading the map…" />
        ) : null
      ) : (
        <DatacenterMap
          initialView={map.view ?? null}
          locations={map.locations}
          onViewChange={(view) => void save(view)}
          onOpen={(id) => void navigate({ to: '/datacenters/$id', params: { id } })}
        />
      )}
    </section>
  )
}
