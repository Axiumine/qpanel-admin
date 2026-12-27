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
  readonly providerColor?: string | null
  readonly providerLogoDataUrl?: string | null | undefined
  readonly geoRegion: { readonly name: string; readonly latitude: number; readonly longitude: number }
  /** The names a popup lists. A map with no popup is given none. */
  readonly servers?: readonly string[]
}

export interface DatacenterMapProps {
  /** The view the map opens at; the whole world when none was saved. Read once: the map keeps its own afterwards. */
  initialView: MapView | null
  locations: readonly MapLocation[]
  /** Called after the admin moved or zoomed the map, once it has rested (and at once when the map goes away). */
  onViewChange: (view: MapView) => void
  /** Opens the datacenter named in a marker's popup. Without it a marker has no popup: the map is of the page that is open. */
  onOpen?: (id: string) => void
  /** The accessible name of the map. */
  label?: string
  /** The size and frame of the map's box. Constant: Leaflet keeps classes of its own on that element. */
  className?: string
}

type MapCallbacks = Pick<DatacenterMapProps, 'onViewChange'> & { readonly onOpen: DatacenterMapProps['onOpen'] }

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

  const line = (text: string): HTMLDivElement => {
    const paragraph = document.createElement('div')

    paragraph.textContent = text
    box.append(paragraph)

    return paragraph
  }

  line(location.geoRegion.name)

  if (location.providerName) {
    const provider = line(location.providerName)

    if (location.providerLogoDataUrl) {
      const logo = document.createElement('img')

      logo.src = location.providerLogoDataUrl
      logo.alt = ''
      logo.className = 'mr-1 inline size-4 object-contain align-text-bottom'
      provider.prepend(logo)
    }
  }

  line(location.servers?.length ? `Servers: ${location.servers.join(', ')}` : 'No servers')

  return box
}

/** The map's own color (`.datacenter-marker`), which a datacenter with no color keeps. */
const MAP_COLOR = 'var(--color-brand)'

/** Where a marker is: datacenters with the same coordinates hide one another. */
const spotOf = ({ geoRegion }: MapLocation): string => `${String(geoRegion.latitude)},${String(geoRegion.longitude)}`

/**
 * What a marker is filled with, given every datacenter on its spot, so that the one drawn on top still tells all of them: the one
 * color they agree on (the map's own for those that have none), and an equal slice of each color otherwise.
 */
const fillOf = (spot: readonly MapLocation[]): string => {
  const colors = [...new Set(spot.map((location) => location.providerColor || MAP_COLOR))]

  if (colors.length === 1) return colors[0] as string

  const slice = (index: number) => `${String((100 * index) / colors.length)}%`

  return `conic-gradient(${colors.map((color, index) => `${color} ${slice(index)} ${slice(index + 1)}`).join(', ')})`
}

/**
 * The datacenters on OpenStreetMap, with Leaflet: a marker each, its popup with the servers. The centre and zoom the admin leaves it
 * at are reported through `onViewChange`.
 *
 * ⚠️ The tiles are images from another origin. nginx answers every page with `Referrer-Policy: no-referrer`, and OpenStreetMap
 * refuses a tile asked without a referrer: the tiles alone send the panel's origin, never a path.
 */
export const DatacenterMap = ({
  initialView,
  locations,
  onViewChange,
  onOpen,
  label = 'Datacenter map',
  // `isolate`: Leaflet stacks its panes up to z-index 1000, which must not reach over a toast or a popup of the app.
  className = 'isolate h-144 w-full rounded-box border border-line'
}: DatacenterMapProps) => {
  const opens = onOpen !== undefined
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

      // Leaflet focuses the map on a press and puts back the scroll of the window alone. Here it is `main` that scrolls, so a map
      // partly out of view jumped under the pointer and the press on a marker opened nothing. Focused first, and in place,
      // Leaflet leaves it as it is.
      const container = map.getContainer()
      const pressed = new AbortController()
      container.addEventListener('mousedown', () => container.focus({ preventScroll: true }), {
        capture: true,
        signal: pressed.signal
      })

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
        pressed.abort()
        map.remove()
      }
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, `startView` never changes, so the map is made once either way
    [startView]
  )

  useEffect(() => {
    if (layer === null) return

    // The page hands a new list on each of its renders, such as when the logos of the providers arrive, and the markers are
    // drawn again: the popup the admin had open is opened on the new one.
    const opened = (layer.getLayers() as L.Marker[]).find((marker) => marker.isPopupOpen())?.options.title

    layer.clearLayers()

    const spots = new Map<string, MapLocation[]>()

    for (const location of locations) spots.set(spotOf(location), [...(spots.get(spotOf(location)) ?? []), location])

    for (const location of locations) {
      const marker = L.marker([location.geoRegion.latitude, location.geoRegion.longitude], {
        icon: L.divIcon({ className: 'datacenter-marker', iconSize: [16, 16] }),
        title: location.name
      }).addTo(layer)

      // A popup is bound only while there is an `onOpen`: once it goes, the markers are drawn again without one.
      if (opens) marker.bindPopup(popupOf(location, (id) => (callbacks.current.onOpen as (id: string) => void)(id)))

      // Set on the element, not written as markup: the marker's class draws the dot, and this only repaints it.
      const dot = marker.getElement() as HTMLElement

      dot.style.background = fillOf(spots.get(spotOf(location)) as MapLocation[])

      // A datacenter's name is its own: no two have it.
      if (location.name === opened) marker.openPopup()
    }
  }, [layer, locations, opens])

  return <div ref={box} role="application" aria-label={label} className={className} />
}
