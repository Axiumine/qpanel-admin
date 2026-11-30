import { fireEvent, within } from '@testing-library/react'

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

/** The sorted columns as the table shows them, left to right: the words, the arrow with its number, and `aria-sort`. */
export const sortedColumns = (table: HTMLElement) =>
  headersOf(table).flatMap((header) => {
    const mark = header.querySelector('[aria-hidden="true"]')

    return mark === null ? [] : [[wordsOf(header), mark.textContent, header.getAttribute('aria-sort')]]
  })
