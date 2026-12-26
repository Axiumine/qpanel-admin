import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/** What the pages say about ISO images when the service refuses: one fixed sentence per code, never the service's text. */
export const ISO_IMAGES_LOAD_UNAVAILABLE = 'Could not load the ISO images. Try again in a moment.'
export const ISO_IMAGE_OPTIONS_UNAVAILABLE = 'Could not load the ISO images to choose from. Try again in a moment.'
export const ISO_IMAGE_GONE = 'This ISO image no longer exists. Reload the page.'
export const ISO_IMAGE_REFUSED = 'The ISO image was not saved: check the name and the icon, and save again.'
export const ISO_IMAGE_NAME_TAKEN = 'There is already an ISO image of that name. Choose another name.'
export const ISO_IMAGE_SAVE_UNAVAILABLE = 'Could not save the ISO image. Try again in a moment.'
export const ISO_IMAGE_IN_USE = 'A server still has this ISO image. Give that server another one first.'
export const ISO_IMAGE_DELETE_UNAVAILABLE = 'Could not delete the ISO image. Try again in a moment.'

/** Why `createIsoImage` or `updateIsoImage` refused. */
export const isoImageSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return ISO_IMAGE_REFUSED
    case ERROR_CODE.conflict:
      return ISO_IMAGE_NAME_TAKEN
    case ERROR_CODE.notFound:
      return ISO_IMAGE_GONE
    default:
      return ISO_IMAGE_SAVE_UNAVAILABLE
  }
}

/** Why `deleteIsoImage` refused. */
export const isoImageDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return ISO_IMAGE_IN_USE
    case ERROR_CODE.notFound:
      return ISO_IMAGE_GONE
    default:
      return ISO_IMAGE_DELETE_UNAVAILABLE
  }
}
