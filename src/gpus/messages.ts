import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/** What the pages say about GPU models when the service refuses: one fixed sentence per code, never the service's text. */
export const GPUS_LOAD_UNAVAILABLE = 'Could not load the GPU models. Try again in a moment.'
export const GPU_OPTIONS_UNAVAILABLE = 'Could not load the GPU models to choose from. Try again in a moment.'
export const GPU_GONE = 'This GPU model no longer exists. Reload the page.'
export const GPU_REFUSED = 'The GPU model was not saved: its name was refused. Change it and save again.'
export const GPU_NAME_TAKEN = 'There is already a GPU model of that name. Choose another name.'
export const GPU_SAVE_UNAVAILABLE = 'Could not save the GPU model. Try again in a moment.'
export const GPU_IN_USE = 'A server still has this GPU model. Remove it from that server first.'
export const GPU_DELETE_UNAVAILABLE = 'Could not delete the GPU model. Try again in a moment.'

/** Why `createGpu` or `updateGpu` refused. */
export const gpuSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return GPU_REFUSED
    case ERROR_CODE.conflict:
      return GPU_NAME_TAKEN
    case ERROR_CODE.notFound:
      return GPU_GONE
    default:
      return GPU_SAVE_UNAVAILABLE
  }
}

/** Why `deleteGpu` refused. */
export const gpuDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return GPU_IN_USE
    case ERROR_CODE.notFound:
      return GPU_GONE
    default:
      return GPU_DELETE_UNAVAILABLE
  }
}
