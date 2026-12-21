import { waitFor } from '@testing-library/react'
import { expect } from 'vitest'

import type { GraphQLCall } from './graphql'

/** The requests of this operation, in the order they were sent. */
export const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

/** Waits until the operation has been sent `count` times. */
export const waitForCalls = async (calls: readonly GraphQLCall[], name: string, count = 1) => {
  await waitFor(() => {
    expect(callsOf(calls, name)).toHaveLength(count)
  })
}
