import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SaveDatacenterDetailMapViewDocument } from '@/api/operations/adminResource/saveDatacenterDetailMapView'
import { DatacenterMap, type MapLocation } from '@/components/datacenters/DatacenterMap'
import { type MapView, SITE_ZOOM } from '@/datacenters/mapView'
import { MAP_VIEW_SAVE_UNAVAILABLE } from '@/datacenters/messages'
import { useToasts } from '@/lib/toasts'

export interface DatacenterSiteMapProps {
  /** The datacenter's point, and what names and colours it. */
  location: Omit<MapLocation, 'servers'>
  /** Where the map was left; on the point itself when it never was. */
  view: MapView | null
}

/**
 * The square map at the side of a datacenter's card, flush with the card's edges: its point, and a view of its own that is kept
 * after every move or zoom. Under the card's values on a narrow screen.
 */
export const DatacenterSiteMap = ({ location, view }: DatacenterSiteMapProps) => {
  const client = useClient()
  const toasts = useToasts()
  const { latitude, longitude } = location.geoRegion

  const save = async (next: MapView) => {
    const result = await client
      .mutation(SaveDatacenterDetailMapViewDocument, { id: location.id, view: next }, CTX_ADMIN_RESOURCE)
      .toPromise()

    if (result.data?.saveDatacenterDetailMapView !== true) {
      toasts.show({ message: MAP_VIEW_SAVE_UNAVAILABLE, tone: 'error', channel: 'datacenter-map' })
    }
  }

  return (
    <DatacenterMap
      label={`Map of ${location.name}`}
      className="datacenter-site-map isolate aspect-square w-full border-t border-line md:aspect-auto md:min-h-80 md:w-80 md:shrink-0 md:border-t-0 md:border-l"
      initialView={view ?? { latitude, longitude, zoom: SITE_ZOOM }}
      locations={[{ ...location, servers: [] }]}
      onViewChange={(next) => void save(next)}
    />
  )
}
