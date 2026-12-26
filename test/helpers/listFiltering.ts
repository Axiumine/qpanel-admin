import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { fill, press } from './forms'
import type { GraphQLStub } from './graphql'

interface ListFiltering {
  /** The name of the list's query. */
  operation: string
  /** Renders the page with a first page of 25 rows of that many in all, and answers once the table is there. */
  open: (total?: number) => Promise<GraphQLStub>
  /** What is typed, each field by its name: one at least for every column of data, a text first. */
  typed: readonly (readonly [field: string, text: string])[]
  /** The `filter` argument all of that makes. */
  filter: Readonly<Record<string, unknown>>
}

/** The tests of the column filters that every list the service filters has to pass, for the page that calls it in its `describe`. */
export const describeListFiltering = ({ operation, open, typed, filter }: ListFiltering) => {
  describe('filtering', () => {
    const listCalls = (stub: GraphQLStub) => stub.calls.filter((call) => call.operationName === operation)

    /** The variables of the list's query number `count`, once it has been sent. */
    const asked = async (stub: GraphQLStub, count: number) => {
      await waitFor(() => {
        expect(listCalls(stub)).toHaveLength(count)
      })

      return listCalls(stub)[count - 1]?.variables
    }

    it('asks once, when the typing pauses, with what every column is filtered by', async () => {
      const stub = await open()
      expect(await asked(stub, 1)).not.toHaveProperty('filter')

      for (const [field, text] of typed) fill(field, text)

      expect(listCalls(stub)).toHaveLength(1)
      expect((await asked(stub, 2))?.filter).toEqual(filter)
    })

    it('goes back to the first page on a filter, keeps it when the page turns, and drops it once emptied', async () => {
      const [field, text] = typed[0] as readonly [string, string]
      const stub = await open(60)

      press('Next page')
      expect(await asked(stub, 2)).toMatchObject({ offset: 25 })
      fill(field, text)
      const filtered = await asked(stub, 3)

      expect(filtered).toMatchObject({ offset: 0 })
      expect(filtered).toHaveProperty('filter')

      fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
      expect(await asked(stub, 4)).toMatchObject({ offset: 25, filter: filtered?.filter })
      fill(field, '')

      // The first page with no filter was asked for when the page opened, and the service is asked again all the same.
      const emptied = await asked(stub, 5)
      expect(emptied).toMatchObject({ offset: 0 })
      expect(emptied).not.toHaveProperty('filter')
    })
  })
}
