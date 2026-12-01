import { fireEvent, within } from '@testing-library/react'
import { expect } from 'vitest'

const headersOf = (table: HTMLElement) => within(table).getAllByRole('columnheader')

/** The words of a header, without what it says of a sort. */
const wordsOf = (header: HTMLElement) => (header.querySelector('button') ?? header).firstChild?.textContent

/** The column header with these words, sorted or not. */
export const headerOf = (table: HTMLElement, words: string) =>
  within(table).getByRole('columnheader', { name: new RegExp(`^${words}($|, sorted )`) })

/** A click on the header with these words, or a Shift+click. */
export const pressHeader = (table: HTMLElement, words: string, shiftKey = false) => {
  fireEvent.click(within(headerOf(table, words)).getByRole('button'), { shiftKey })
}

/** The words of the headers that can be pressed to sort. */
export const sortableColumns = (table: HTMLElement) =>
  headersOf(table)
    .filter((header) => header.querySelector('button') !== null)
    .map(wordsOf)

/** The arrows of a header the table is not sorted by. */
const UNSORTED = '↕'

/**
 * The sorted columns as the table shows them, left to right: the words, the arrow with its number, and `aria-sort`.
 *
 * It holds every header of the table to the rule on the way: one that can be pressed shows arrows, both ways and with no `aria-sort`
 * while the table is not sorted by it, and any other (the one of the buttons) is for a screen reader alone.
 */
export const sortedColumns = (table: HTMLElement) =>
  headersOf(table).flatMap((header) => {
    if (header.querySelector('button') === null) {
      expect(header.childElementCount).toBe(1)
      expect(header.firstElementChild).toHaveClass('sr-only')
      expect(header.firstElementChild?.textContent).toBe(header.textContent)

      return []
    }
    const marks = header.querySelectorAll('[aria-hidden="true"]')
    expect(marks).toHaveLength(1)
    const mark = marks[0]?.textContent

    if (mark === UNSORTED) {
      expect(header).not.toHaveAttribute('aria-sort')

      return []
    }

    return [[wordsOf(header), mark, header.getAttribute('aria-sort')]]
  })
