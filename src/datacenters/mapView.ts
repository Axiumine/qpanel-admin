/** Where the datacenter map is looking: its centre and its zoom level. */
export interface MapView {
  readonly latitude: number
  readonly longitude: number
  readonly zoom: number
}

/** The whole world, until a view has been saved. */
export const WORLD_VIEW: MapView = { latitude: 25, longitude: 10, zoom: 2 }

/** The zoom the map of one datacenter opens at until a view has been saved: a town and its surroundings. */
export const SITE_ZOOM = 12

/** The deepest zoom level of OpenStreetMap's tiles, which is the deepest the service keeps. */
export const MAP_ZOOM_MAX = 19

/** How long the map rests after a move before its view is sent: a wheel's worth of zoom steps is saved once. */
export const MAP_SAVE_DELAY_MS = 500
