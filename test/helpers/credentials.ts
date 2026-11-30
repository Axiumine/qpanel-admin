import { screen, within } from '@testing-library/react'

/** The line of a credential in a table of accounts or users, found by its username. */
export const credentialRow = (username: string, scope: Pick<typeof screen, 'getByRole'> = screen) =>
  scope.getByRole('rowheader', { name: username }).closest('tr') as HTMLElement

/** What each cell of a line says, left to right. The cell of the buttons says nothing: a button is an icon. */
export const cellsOf = (row: HTMLElement) => [...row.children].map((cell) => cell.textContent)

/** The words of a table's column headers, left to right, without what they say of a sort. */
export const columnsOf = (table: HTMLElement) =>
  within(table)
    .getAllByRole('columnheader')
    .map((header) => (header.querySelector('button') ?? header).firstChild?.textContent)

/** What a password's line writes: the mask, the password once it is revealed, or that none is stored. */
export const passwordText = (owner: string, scope: Pick<typeof screen, 'getByRole'> = screen) =>
  scope.getByRole('group', { name: `Password of ${owner}` }).querySelector('span')?.textContent

/** The names of the buttons of a line, left to right. */
export const buttonsOf = (row: HTMLElement) =>
  within(row)
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
