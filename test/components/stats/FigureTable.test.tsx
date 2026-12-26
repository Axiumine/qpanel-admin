import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { FigureRow } from '@/components/stats/FigureTable'
import { FigureTable } from '@/components/stats/FigureTable'

import { stubLocale } from '../../helpers/locale'
import { pressHeader, sortableColumns, sortedColumns } from '../../helpers/sorting'
import { rowsOf } from '../../helpers/statsPage'

/** A name, and money that sorts by its cents and reads in euro: the text of the cell would order otherwise. */
const row = (name: string, cents: number | null): FigureRow => ({
  key: name,
  cells: [{ value: name }, { value: cents, ...(cents === null ? {} : { content: `€${cents.toLocaleString('en')}` }) }]
})

const ROWS = [row('beta', 900), row('Alpha', 1000), row('gamma', null), row('delta', 900)]
const TOTAL: FigureRow = { key: 'total', cells: [{ value: 'Total' }, { value: 1 }] }

const table = () => screen.getByRole('table', { name: 'Money' })
const lines = () =>
  rowsOf('Money')
    .slice(1)
    .map((cells) => cells.join(' '))

const open = (totals?: readonly FigureRow[]) =>
  render(<FigureTable label="Money" headers={['Name', 'Amount']} rows={ROWS} {...(totals === undefined ? {} : { totals })} />)

describe('FigureTable', () => {
  it('shows the rows in the order they are given, each column sortable, and a dash for a value there is none of', () => {
    open()

    expect(lines()).toEqual(['beta €900', 'Alpha €1,000', 'gamma —', 'delta €900'])
    expect(sortableColumns(table())).toEqual(['Name', 'Amount'])
    expect(sortedColumns(table())).toEqual([])
    expect(table().parentElement).toMatchSnapshot()
  })

  it('sorts by the value of a column, not by its text, with the missing one last both ways, and goes back', () => {
    open()

    pressHeader(table(), 'Amount')
    expect(lines()).toEqual(['beta €900', 'delta €900', 'Alpha €1,000', 'gamma —'])
    expect(sortedColumns(table())).toEqual([['Amount', '▲', 'ascending']])

    pressHeader(table(), 'Amount')
    expect(lines()).toEqual(['Alpha €1,000', 'beta €900', 'delta €900', 'gamma —'])
    expect(sortedColumns(table())).toEqual([['Amount', '▼', 'descending']])

    pressHeader(table(), 'Amount')
    expect(lines()).toEqual(['beta €900', 'Alpha €1,000', 'gamma —', 'delta €900'])
    expect(sortedColumns(table())).toEqual([])
  })

  it('writes a number with no content of its own the way of the locale', () => {
    stubLocale('it-IT')

    render(
      <FigureTable
        label="Money"
        headers={['Name', 'Amount']}
        rows={[{ key: 'many', cells: [{ value: 'Many' }, { value: 1_234_567 }] }]}
      />
    )

    expect(lines()).toEqual(['Many 1.234.567'])
  })

  it('sorts text without regard to case', () => {
    open()

    pressHeader(table(), 'Name')

    expect(lines()).toEqual(['Alpha €1,000', 'beta €900', 'delta €900', 'gamma —'])
  })

  it('sorts by a second column the rows the first leaves equal, after a Shift+click', () => {
    open()

    pressHeader(table(), 'Amount')
    pressHeader(table(), 'Name', true)
    pressHeader(table(), 'Name', true)

    expect(lines()).toEqual(['delta €900', 'beta €900', 'Alpha €1,000', 'gamma —'])
    expect(sortedColumns(table())).toEqual([
      ['Name', '▼2', null],
      ['Amount', '▲1', 'ascending']
    ])
  })

  it('keeps a total under the rows however they are sorted', () => {
    open([TOTAL])

    expect(lines().at(-1)).toBe('Total 1')
    pressHeader(table(), 'Amount')
    expect(lines()).toEqual(['beta €900', 'delta €900', 'Alpha €1,000', 'gamma —', 'Total 1'])
    pressHeader(table(), 'Amount')
    expect(lines().at(-1)).toBe('Total 1')
    pressHeader(table(), 'Name')
    expect(lines().at(-1)).toBe('Total 1')
  })

  it('names each cell of the body for its header', () => {
    open()

    expect(screen.getAllByRole('cell').filter((cell) => cell.closest('tbody') !== null)).toHaveLength(8)
  })

  const type = (name: string, value: string) => {
    fireEvent.change(screen.getByLabelText(`Filter ${name}`), { target: { value } })
  }

  it('filters a column by a text it contains unless told otherwise, and keeps the total', () => {
    open([TOTAL])

    type('Name', 'ta')

    expect(lines()).toEqual(['beta €900', 'delta €900', 'Total 1'])
  })

  it('filters a column the way it is told: a range of money, or one of the values the rows hold', () => {
    render(<FigureTable label="Money" headers={['Name', 'Amount']} kinds={{ Name: 'choice', Amount: 'money' }} rows={ROWS} />)

    type('Amount min', '9.50')
    expect(lines()).toEqual(['Alpha €1,000'])
    type('Amount min', '')
    type('Name', 'beta')

    expect(lines()).toEqual(['beta €900'])
  })
})
