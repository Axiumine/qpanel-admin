import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { GraphQLStub } from './graphql'
import { headerOf, pressHeader, sortableColumns, sortedColumns } from './sorting'

/** A column of a list: the words of its header, and the field the service is asked to sort by. */
type Column = readonly [words: string, field: string]

interface ListSorting {
  /** The name of the list's query. */
  operation: string
  table: () => HTMLElement
  /** Renders the page with a first page of 25 rows of that many in all, and answers once the table is there. */
  open: (total?: number) => Promise<GraphQLStub>
  /** Every column of data, in the order the table shows them. */
  columns: readonly Column[]
  /** Two of them, for a sort of several. */
  first: Column
  second: Column
}

/** The tests of the sort that every list the service sorts has to pass, for the page that calls it inside its own `describe`. */
export const describeListSorting = ({ operation, table, open, columns, first, second }: ListSorting) => {
  const [firstWords, firstField] = first
  const [secondWords, secondField] = second

  describe('sorting', () => {
    const listCalls = (stub: GraphQLStub) => stub.calls.filter((call) => call.operationName === operation)

    /** The sort of the list's query number `count`, once it has been sent. */
    const sortAsked = async (stub: GraphQLStub, count: number) => {
      await waitFor(() => {
        expect(listCalls(stub)).toHaveLength(count)
      })

      return listCalls(stub)[count - 1]?.variables.sort
    }

    it('offers every column of data, and shows no sort while the order is the default one', async () => {
      await open()

      expect(sortableColumns(table())).toEqual(columns.map(([words]) => words))
      expect(sortedColumns(table())).toEqual([])
    })

    it('asks the service for the field of the column that is pressed, and that one alone', async () => {
      const stub = await open()

      for (const [index, [words, field]] of columns.entries()) {
        pressHeader(table(), words)

        expect(await sortAsked(stub, index + 2)).toEqual([{ field, direction: 'ASC' }])
        expect(sortedColumns(table())).toEqual([[words, '▲', 'ascending']])
      }
    })

    it('goes from ascending to descending and back to the default order on the clicks of one header', async () => {
      const stub = await open()

      pressHeader(table(), firstWords)
      expect(await sortAsked(stub, 2)).toEqual([{ field: firstField, direction: 'ASC' }])
      pressHeader(table(), firstWords)
      expect(await sortAsked(stub, 3)).toEqual([{ field: firstField, direction: 'DESC' }])
      expect(sortedColumns(table())).toEqual([[firstWords, '▼', 'descending']])
      pressHeader(table(), firstWords)

      // The default order was asked for when the page opened: the answer is at hand, and the service is asked again all the same.
      expect(await sortAsked(stub, 4)).toEqual([])
      expect(sortedColumns(table())).toEqual([])
    })

    it('asks for several columns in the order they were added with Shift+click, and numbers them', async () => {
      const stub = await open()

      pressHeader(table(), secondWords)
      await sortAsked(stub, 2)
      pressHeader(table(), firstWords, true)

      expect(await sortAsked(stub, 3)).toEqual([
        { field: secondField, direction: 'ASC' },
        { field: firstField, direction: 'ASC' }
      ])
      expect(headerOf(table(), secondWords)).toHaveAttribute('aria-sort', 'ascending')
      expect(headerOf(table(), firstWords)).not.toHaveAttribute('aria-sort')
      expect(within(headerOf(table(), firstWords)).getByRole('button')).toHaveAccessibleName(
        `${firstWords}, sorted ascending, priority 2 of 2`
      )

      pressHeader(table(), secondWords, true)

      expect(await sortAsked(stub, 4)).toEqual([
        { field: secondField, direction: 'DESC' },
        { field: firstField, direction: 'ASC' }
      ])
    })

    it('goes back to the first page when the sort changes, and keeps the sort when the page turns', async () => {
      const stub = await open(60)

      fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
      await sortAsked(stub, 2)
      pressHeader(table(), secondWords)
      await sortAsked(stub, 3)

      expect(listCalls(stub)[2]?.variables).toMatchObject({ offset: 0 })

      fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))

      expect(await sortAsked(stub, 4)).toEqual([{ field: secondField, direction: 'ASC' }])
      expect(listCalls(stub)[3]?.variables).toMatchObject({ offset: 25 })
    })
  })
}
