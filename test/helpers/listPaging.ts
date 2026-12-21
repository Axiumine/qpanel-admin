import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import type { GraphQLStub } from './graphql'
import { expectOff, expectOn } from './icons'

/** The rows of one answer: the number of its first row, and how many it has. */
export type PageOfRows = readonly [first: number, count: number]

/** The answers of the walk: three pages of 60 rows, and the second once more on the way back. */
const WALK: readonly PageOfRows[] = [
  [1, 25],
  [26, 25],
  [51, 10],
  [26, 25]
]

interface ListPaging {
  /** The name of the list's query. */
  operation: string
  /** Renders the page with these pages, of 60 rows in all, as the list's answers, and answers once the table is there. */
  open: (pages: readonly PageOfRows[]) => Promise<GraphQLStub>
}

/** The test of the walk through the pages that every paged list has to pass, for the page that calls it inside its own `describe`. */
export const itWalksThePages = ({ operation, open }: ListPaging) => {
  it('walks the pages, 25 rows each, there and back, and stops at the ends', async () => {
    const stub = await open(WALK)
    const asked = (count: number) => stub.calls.filter((call) => call.operationName === operation)[count - 1]?.variables
    const previous = () => screen.getByRole('button', { name: 'Previous page' })
    const next = () => screen.getByRole('button', { name: 'Next page' })

    expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
    expectOff(previous())
    expectOn(next())

    fireEvent.click(next())
    expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
    expect(asked(2)).toMatchObject({ offset: 25, limit: 25 })

    fireEvent.click(next())
    expect(await screen.findByText('51–60 of 60')).toBeInTheDocument()
    expect(asked(3)).toMatchObject({ offset: 50 })
    expectOff(next())
    expectOn(previous())

    fireEvent.click(previous())
    expect(await screen.findByText('26–50 of 60')).toBeInTheDocument()
    expect(asked(4)).toMatchObject({ offset: 25 })
  })
}
