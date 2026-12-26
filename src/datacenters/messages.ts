import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/**
 * What the datacenter pages say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/registrars/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 */
export const DATACENTERS_LOAD_UNAVAILABLE = 'Could not load the datacenters. Try again in a moment.'
export const DATACENTER_LOAD_UNAVAILABLE = 'Could not load the datacenter. Try again in a moment.'
export const DATACENTER_GONE = 'This datacenter no longer exists. Reload the page.'
export const DATACENTER_REFUSED = 'The datacenter was not saved: a value was refused. Check the fields and save again.'
export const DATACENTER_NAME_TAKEN = 'A datacenter with this name already exists. Choose another name.'
export const DATACENTER_SAVE_UNAVAILABLE = 'Could not save the datacenter. Try again in a moment.'
export const DATACENTER_IN_USE = 'This datacenter still hosts instance nodes or servers. Move or delete them first.'
export const DATACENTER_DELETE_UNAVAILABLE = 'Could not delete the datacenter. Try again in a moment.'
export const DATACENTER_OPTIONS_UNAVAILABLE = 'Could not load the datacenters to choose from. Try again in a moment.'

export const DATACENTER_MAP_UNAVAILABLE = 'Could not load the datacenter map. Try again in a moment.'
export const MAP_VIEW_SAVE_UNAVAILABLE = 'Could not save the map view. Move the map to try again.'
export const GEO_SEARCH_TOO_FAST = 'One search a second: wait a moment and search again.'
export const GEO_SEARCH_UNAVAILABLE = 'The place search is not available. Try again in a moment.'
export const GEO_SEARCH_EMPTY = 'No place found.'

/** Why `geoRegionSearch` refused: the panel sends one search a second to OpenStreetMap, or OpenStreetMap did not answer. */
export const geoSearchFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.rateLimited ? GEO_SEARCH_TOO_FAST : GEO_SEARCH_UNAVAILABLE

/** Why `datacenter(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const datacenterLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? DATACENTER_GONE : DATACENTER_LOAD_UNAVAILABLE

/** Why `createDatacenter` or `updateDatacenter` refused. `CONFLICT` is the one way a name can clash: it is unique. */
export const datacenterSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return DATACENTER_REFUSED
    case ERROR_CODE.conflict:
      return DATACENTER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return DATACENTER_GONE
    default:
      return DATACENTER_SAVE_UNAVAILABLE
  }
}

/** Why `deleteDatacenter` refused. `CONFLICT` is an instance that still has a node here, or a server of its own: those go first. */
export const datacenterDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return DATACENTER_IN_USE
    case ERROR_CODE.notFound:
      return DATACENTER_GONE
    default:
      return DATACENTER_DELETE_UNAVAILABLE
  }
}
