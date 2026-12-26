import { screen, within } from '@testing-library/react'
import { expect } from 'vitest'

import { notToasts } from './toasts'

/** The headline figures of a region, or of the whole page: each name with its value. */
export const figures = (container: HTMLElement = screen.getByRole('main')) =>
  within(container)
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent])

/**
 * The rows of a table, its header row first and without its row of filters, as the text of their cells: of a header that sorts, its
 * words, without the arrows it shows while the table is not sorted by it.
 */
export const rowsOf = (name: string) =>
  within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .filter((row) => !row.classList.contains('filters'))
    .map((row) => Array.from(row.querySelectorAll('th, td'), (cell) => cell.textContent?.replace(/↕$/u, '')))

/** Each bar of a chart: its text, and the width it is drawn with. */
export const barsOf = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((item) => {
      const bar = item.querySelector<HTMLElement>('[aria-hidden="true"] > div')

      return [item.textContent, bar?.style.width]
    })

/** A statistics page that could not be read says its own sentence, and shows no figure, no loading line and nothing the service said. */
export const expectLoadFailure = async (sentence: string, serviceMessage: string) => {
  expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
  expect(screen.queryByRole('region', { name: notToasts })).not.toBeInTheDocument()
  expect(screen.queryByRole('term')).not.toBeInTheDocument()
  expect(screen.queryByText('Loading the statistics…')).not.toBeInTheDocument()
  expect(screen.queryByText(new RegExp(serviceMessage, 'u'))).not.toBeInTheDocument()
}
