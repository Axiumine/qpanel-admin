import type { OperationContext } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'

/**
 * The context of the note operations. The typename is named by hand: a page with no note answers `null`, which names none, and
 * urql's document cache would then keep that answer after the note is written.
 */
export const CTX_PAGE_NOTE: Partial<OperationContext> = Object.freeze({
  ...CTX_ADMIN_RESOURCE,
  additionalTypenames: ['PageNote']
})
