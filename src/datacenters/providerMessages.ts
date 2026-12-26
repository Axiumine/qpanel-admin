import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/**
 * What the datacenter provider pages say when the service refuses, in this file's words and not the service's (the same rule as
 * `src/registrars/messages.ts`): one fixed sentence per code. ⚠️ Nothing here names a password, a secret id or a username.
 */
export const PROVIDERS_LOAD_UNAVAILABLE = 'Could not load the datacenter providers. Try again in a moment.'
export const PROVIDER_LOAD_UNAVAILABLE = 'Could not load the datacenter provider. Try again in a moment.'
export const PROVIDER_GONE = 'This datacenter provider no longer exists. Reload the page.'
export const PROVIDER_REFUSED = 'The datacenter provider was not saved: a value was refused. Check the fields and save again.'
export const PROVIDER_NAME_TAKEN = 'A datacenter provider with this name already exists. Choose another name.'
export const PROVIDER_SAVE_UNAVAILABLE = 'Could not save the datacenter provider. Try again in a moment.'
export const PROVIDER_IN_USE = 'A datacenter still uses this provider. Give it another provider first.'
export const PROVIDER_DELETE_UNAVAILABLE = 'Could not delete the datacenter provider. Try again in a moment.'
export const PROVIDER_OPTIONS_UNAVAILABLE = 'Could not load the providers to choose from. Try again in a moment.'

/** Why `datacenterProvider(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const providerLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? PROVIDER_GONE : PROVIDER_LOAD_UNAVAILABLE

/** Why `createDatacenterProvider` or `updateDatacenterProvider` refused. `CONFLICT` is the one way a name can clash. */
export const providerSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return PROVIDER_REFUSED
    case ERROR_CODE.conflict:
      return PROVIDER_NAME_TAKEN
    case ERROR_CODE.notFound:
      return PROVIDER_GONE
    default:
      return PROVIDER_SAVE_UNAVAILABLE
  }
}

/** Why `deleteDatacenterProvider` refused. `CONFLICT` is a datacenter that still names the provider. */
export const providerDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return PROVIDER_IN_USE
    case ERROR_CODE.notFound:
      return PROVIDER_GONE
    default:
      return PROVIDER_DELETE_UNAVAILABLE
  }
}
