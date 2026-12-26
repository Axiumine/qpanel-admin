import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/**
 * What the instance pages say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/registrars/messages.ts`): one fixed sentence per code, never the service's text and never a name or a value.
 */
export const INSTANCES_LOAD_UNAVAILABLE = 'Could not load the instances. Try again in a moment.'
export const INSTANCE_LOAD_UNAVAILABLE = 'Could not load the instance. Try again in a moment.'
export const INSTANCE_GONE = 'This instance no longer exists. Reload the page.'
export const INSTANCE_REFUSED =
  'The instance was not saved: a value was refused. Check the fields and the nodes, and save again.'
export const INSTANCE_NAME_TAKEN = 'An instance with this name already exists. Choose another name.'
export const INSTANCE_SAVE_UNAVAILABLE = 'Could not save the instance. Try again in a moment.'
export const INSTANCE_IN_USE = 'An application database still uses this instance. Delete the database first.'
export const INSTANCE_DELETE_UNAVAILABLE = 'Could not delete the instance. Try again in a moment.'
export const DATACENTERS_FILTER_UNAVAILABLE = 'Could not load the datacenters to filter by. Try again in a moment.'

/** Why `dbInstance(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const instanceLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? INSTANCE_GONE : INSTANCE_LOAD_UNAVAILABLE

/** Why `createDbInstance` or `updateDbInstance` refused. `CONFLICT` is the one way a name can clash: it is unique. */
export const instanceSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return INSTANCE_REFUSED
    case ERROR_CODE.conflict:
      return INSTANCE_NAME_TAKEN
    case ERROR_CODE.notFound:
      return INSTANCE_GONE
    default:
      return INSTANCE_SAVE_UNAVAILABLE
  }
}

/** Why `deleteDbInstance` refused. `CONFLICT` is an application database that still uses the instance. */
export const instanceDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return INSTANCE_IN_USE
    case ERROR_CODE.notFound:
      return INSTANCE_GONE
    default:
      return INSTANCE_DELETE_UNAVAILABLE
  }
}
