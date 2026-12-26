import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/**
 * What the registrar pages say when the service refuses, in this file's words and not the service's.
 *
 * The resource service answers a code and one fixed message, and a message is something a release on the other side can change. A code
 * has a sentence here, written for the person who just pressed the button; it never quotes the service and never names a row.
 */
export const REGISTRARS_LOAD_UNAVAILABLE = 'Could not load the registrars. Try again in a moment.'
export const REGISTRAR_LOAD_UNAVAILABLE = 'Could not load the registrar. Try again in a moment.'
export const REGISTRAR_GONE = 'This registrar no longer exists. Reload the page.'
export const REGISTRAR_REFUSED = 'The registrar was not saved: check the name, the website address and the icon, and save again.'
export const REGISTRAR_NAME_TAKEN = 'A registrar with this name already exists. Choose another name.'
export const REGISTRAR_SAVE_UNAVAILABLE = 'Could not save the registrar. Try again in a moment.'
export const REGISTRAR_HAS_DOMAINS = 'This registrar still has domains. Move or delete them first.'
export const REGISTRAR_DELETE_UNAVAILABLE = 'Could not delete the registrar. Try again in a moment.'

/** Why `registrar(id)` found nothing: the row is gone (deleted from another tab), or the service could not be asked. */
export const registrarLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? REGISTRAR_GONE : REGISTRAR_LOAD_UNAVAILABLE

/** Why `createRegistrar` or `updateRegistrar` refused. `CONFLICT` is the one way a name can clash: it is unique. */
export const registrarSaveFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return REGISTRAR_REFUSED
    case ERROR_CODE.conflict:
      return REGISTRAR_NAME_TAKEN
    case ERROR_CODE.notFound:
      return REGISTRAR_GONE
    default:
      return REGISTRAR_SAVE_UNAVAILABLE
  }
}

/** Why `deleteRegistrar` refused. `CONFLICT` is a domain that still names the registrar: the admin has to move or delete it first. */
export const registrarDeleteFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.conflict:
      return REGISTRAR_HAS_DOMAINS
    case ERROR_CODE.notFound:
      return REGISTRAR_GONE
    default:
      return REGISTRAR_DELETE_UNAVAILABLE
  }
}
