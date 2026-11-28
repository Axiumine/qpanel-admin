import type { CombinedError } from '@urql/core'

import { codeOf, ERROR_CODE } from '@/api/errors'
import { CLIENT_GONE } from '@/clients/messages'

/** What the statistics pages say, in this file's words and not the service's: one fixed sentence for each thing that can go wrong. */
export const STATS_LOAD_UNAVAILABLE = 'Could not load the statistics. Try again in a moment.'
export const NO_SUCH_ENGINE = 'There is no such engine.'

/** Why a client's figures could not be read: the client is gone (deleted from another tab), or the service could not be asked. */
export const clientStatsLoadFailure = (error: CombinedError | undefined): string =>
  codeOf(error) === ERROR_CODE.notFound ? CLIENT_GONE : STATS_LOAD_UNAVAILABLE
