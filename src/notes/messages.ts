import type { CombinedError } from 'urql'

import { codeOf, ERROR_CODE } from '@/api/errors'

/** The longest note the service takes. */
export const PAGE_NOTE_MAX = 10_000

export const PAGE_NOTE_READ_UNAVAILABLE = 'Could not read the note. Close it and open it again.'
export const PAGE_NOTE_REFUSED = `The note was not saved: it takes at most ${PAGE_NOTE_MAX} characters.`
export const PAGE_NOTE_SAVE_UNAVAILABLE = 'Could not save the note. Try again in a moment.'

/** Why `savePageNote` refused. */
export const pageNoteSaveFailure = (error: CombinedError): string =>
  codeOf(error) === ERROR_CODE.badUserInput ? PAGE_NOTE_REFUSED : PAGE_NOTE_SAVE_UNAVAILABLE
