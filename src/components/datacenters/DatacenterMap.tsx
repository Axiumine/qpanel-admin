import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'

import { MAP_SAVE_DELAY_MS, MAP_ZOOM_MAX, type MapView, WORLD_VIEW } from '@/datacenters/mapView'
import { env } from '@/env'

/** A datacenter on the map. */
export interface MapLocation {
  readonly id: string
  readonly name: string
  readonly providerName?: string | null
  readonly geoRegion: { readonly name: string; readonly latitude: number; readonly longitude: number }
  readonly servers: readonly string[]
}

export interface DatacenterMapProps {
  /** The view the map opens at; the whole world when none was saved. Read once: the map keeps its own afterwards. */
  initialView: MapView | null
  locations: readonly MapLocation[]
  /** Called after the admin moved or zoomed the map, once it has rested (and at once when the map goes away). */
  onViewChange: (view: MapView) => void
  onOpen: (id: string) => void
}

type MapCallbacks = Pick<DatacenterMapProps, 'onViewChange' | 'onOpen'>

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'

/** What a marker says when it is opened. Built as nodes with `textContent`: a name is text, never markup. */
const popupOf = (location: MapLocation, onOpen: (id: string) => void): HTMLElement => {
  const box = document.createElement('div')
  const link = document.createElement('a')

  link.href = `/datacenters/${location.id}`
  link.textContent = location.name
  link.addEventListener('click', (event) => {
    event.preventDefault()
    onOpen(location.id)
  })
  box.append(link)

  const lines = [
    location.geoRegion.name,
    ...(location.providerName ? [location.providerName] : []),
    location.servers.length === 0 ? 'No servers' : `Servers: ${location.servers.join(', ')}`
  ]

  for (const line of lines) {
    const paragraph = document.createElement('div')

    paragraph.textContent = line
    box.append(paragraph)
  }

  return box
}

/**
 * The datacenters on OpenStreetMap, with Leaflet: a marker each, its popup with the servers. The centre and zoom the admin leaves it
 * at are reported through `onViewChange`.
 *
 * ⚠️ The tiles are images from another origin. nginx answers every page with `Referrer-Policy: no-referrer`, and OpenStreetMap
 * refuses a tile asked without a referrer: the tiles alone send the panel's origin, never a path.
 */
export const DatacenterMap = ({ initialView, locations, onViewChange, onOpen }: DatacenterMapProps) => {
  const box = useRef<HTMLDivElement>(null)
  const [layer, setLayer] = useState<L.LayerGroup | null>(null)
  // The latest callbacks, for the listeners the map was made with. The first effect below fills it before the map is made.
  const callbacks = useRef({} as MapCallbacks)
  const [startView] = useState(initialView ?? WORLD_VIEW)

  useEffect(() => {
    callbacks.current = { onViewChange, onOpen }
  })

  useEffect(
    () => {
      const map = L.map(box.current as HTMLDivElement, {
        center: [startView.latitude, startView.longitude],
        zoom: startView.zoom,
        // Panning past the date line comes back to the same world, markers included.
        worldCopyJump: true
      })
      let pending: MapView | null = null
      let timer: number | undefined

      map.attributionControl.setPrefix(false)
      L.tileLayer(env.mapTileUrl, { attribution: ATTRIBUTION, maxZoom: MAP_ZOOM_MAX, referrerPolicy: 'origin' }).addTo(map)

      const flush = () => {
        window.clearTimeout(timer)

        if (pending === null) return

        callbacks.current.onViewChange(pending)
        pending = null
      }

      // Listened to from here on, so that opening the map saves nothing.
      map.on('moveend', () => {
        const { lat, lng } = map.getCenter().wrap()

        pending = { latitude: lat, longitude: lng, zoom: map.getZoom() }
        window.clearTimeout(timer)
        timer = window.setTimeout(flush, MAP_SAVE_DELAY_MS)
      })
      setLayer(L.layerGroup().addTo(map))

      return () => {
        flush()
        map.remove()
      }
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, `startView` never changes, so the map is made once either way
    [startView]
  )

  useEffect(() => {
    if (layer === null) return

    layer.clearLayers()

    for (const location of locations) {
      L.marker([location.geoRegion.latitude, location.geoRegion.longitude], {
        icon: L.divIcon({ className: 'datacenter-marker', iconSize: [16, 16] }),
        title: location.name
      })
        .bindPopup(popupOf(location, (id) => callbacks.current.onOpen(id)))
        .addTo(layer)
    }
  }, [layer, locations])

  // `isolate`: Leaflet stacks its panes up to z-index 1000, which must not reach over a toast or a popup of the app.
  return (
    <div
      ref={box}
      role="application"
      aria-label="Datacenter map"
      className="isolate h-144 w-full rounded-box border border-line"
    />
  )
}
