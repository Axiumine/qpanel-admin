import { screen, waitFor, within } from '@testing-library/react'
import { expect } from 'vitest'

import type { GraphQLCall } from './graphql'

/** What a test of a list page reads: the table of this name, and the requests of the list's query. */
export const listTable = (tableName: string, operation: string) => {
  const listCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === operation)
  const table = () => screen.getByRole('table', { name: tableName })

  return {
    listCalls,
    table,
    /** The row that shows this text. */
    rowOf: (name: string) => within(table()).getByText(name).closest('tr') as HTMLElement,
    /** The first cell of every row, in the order shown. */
    names: () =>
      within(table())
        .getAllByRole('row')
        // The headers and the filters.
        .slice(2)
        .map((row) => within(row).getAllByRole('cell')[0]?.textContent),
    /** Waits until the list has been asked for `count` times. */
    waitForCalls: async (calls: readonly GraphQLCall[], count: number) => {
      await waitFor(() => {
        expect(listCalls(calls)).toHaveLength(count)
      })
    }
  }
}
