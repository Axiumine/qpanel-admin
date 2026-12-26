import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'

/** What a credential's form and list say when the service refuses, in this file's words: one fixed sentence per code, never a value. */
export const CREDENTIAL_REFUSED = 'The credential was not saved: a value was refused. Check the fields and save again.'
export const CREDENTIAL_LABEL_TAKEN = 'This service already has a credential with that label. Choose another label.'
export const CREDENTIAL_GONE = 'This credential no longer exists. Reload the page.'
export const CREDENTIAL_SERVICE_GONE = 'This service no longer exists. Reload the page.'
export const CREDENTIAL_SAVE_UNAVAILABLE = 'Could not save the credential. Try again in a moment.'
export const CREDENTIAL_DELETE_UNAVAILABLE = 'Could not delete the credential. Try again in a moment.'

/** Why `createServiceCredential` refused: a `NOT_FOUND` there is the service. */
export const credentialCreateFailure = (error: CombinedError | undefined): string => {
  switch (codeOf(error)) {
    case ERROR_CODE.badUserInput:
      return CREDENTIAL_REFUSED
    case ERROR_CODE.conflict:
      return CREDENTIAL_LABEL_TAKEN
    case ERROR_CODE.notFound:
      return CREDENTIAL_SERVICE_GONE
    default:
      return CREDENTIAL_SAVE_UNAVAILABLE
  }
}

/** Why `updateServiceCredential` refused: a `NOT_FOUND` there is the credential. */
export const credentialUpdateFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CREDENTIAL_GONE : credentialCreateFailure(error)

/** Why `deleteServiceCredential` refused. */
export const credentialDeleteFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CREDENTIAL_GONE : CREDENTIAL_DELETE_UNAVAILABLE
