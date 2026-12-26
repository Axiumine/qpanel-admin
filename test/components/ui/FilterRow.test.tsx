import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { FilterColumn } from '@/components/ui/FilterRow'
import { FilterRow } from '@/components/ui/FilterRow'
import type { FilterValues } from '@/lists/filters'
import { DATE_FILTER, MONEY_FILTER, NUMBER_FILTER, TEXT_FILTER } from '@/lists/filters'

const COLUMNS: readonly FilterColumn[] = [
  { key: 'name', label: 'Name', filter: TEXT_FILTER },
  {
    key: 'kind',
    label: 'Kind',
    filter: {
      kind: 'choice',
      options: [
        { value: 'a', label: 'First' },
        { value: 'b', label: 'Second' }
      ]
    }
  },
  { key: 'day', label: 'Created', filter: DATE_FILTER },
  { key: 'count', label: 'Nodes', filter: NUMBER_FILTER },
  { key: 'price', label: 'Price', filter: MONEY_FILTER },
  { key: 'actions', label: 'Actions', filter: undefined }
]

const mount = (values: FilterValues = {}, end?: string) => {
  const onFilter = vi.fn()
  render(
    <table>
      <thead>
        <FilterRow columns={COLUMNS} values={values} onFilter={onFilter} {...(end === undefined ? {} : { end })} />
      </thead>
    </table>
  )

  return onFilter
}

const field = (name: string) => screen.getByLabelText(`Filter ${name}`)
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } })

describe('FilterRow', () => {
  it('has a cell for each column, saying which filter it is where the table is stacked, and none for buttons', () => {
    mount()

    const cells = screen.getAllByRole('cell')
    expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual([
      'Filter Name',
      'Filter Kind',
      'Filter Created',
      'Filter Nodes',
      'Filter Price',
      null
    ])
    expect(screen.getByRole('row')).toHaveClass('filters')
    expect(cells[0]).toHaveClass('border-b', 'px-2')
    expect(cells[5]).toHaveClass('border-b', 'px-2')
    expect(cells[5]).toBeEmptyDOMElement()
  })

  it('ends with an empty cell of its own classes over the buttons of a table that asks for one', () => {
    mount({}, 'sticky')

    const cells = screen.getAllByRole('cell')
    expect(cells).toHaveLength(7)
    expect(cells[6]).toHaveAttribute('class', 'sticky')
    expect(cells[6]).toBeEmptyDOMElement()
  })

  it('takes a text of at most 200 characters', () => {
    const onFilter = mount({ name: 'acme' })

    expect(field('Name')).toHaveValue('acme')
    expect(field('Name')).toHaveAttribute('maxlength', '200')
    type('Name', 'ac')
    expect(onFilter).toHaveBeenLastCalledWith('name', 'ac')
  })

  it('takes one of the choices, or all of them', () => {
    const onFilter = mount({ kind: 'b' })

    expect(field('Kind')).toHaveValue('b')
    expect(
      screen.getAllByRole<HTMLOptionElement>('option').map((option) => [option.value, option.getAttribute('label')])
    ).toEqual([
      ['', 'All'],
      ['a', 'First'],
      ['b', 'Second']
    ])
    type('Kind', 'a')
    expect(onFilter).toHaveBeenLastCalledWith('kind', 'a')
  })

  it.each([
    ['Created', 'day', 'date', 'from', 'to', null, '2026-01-01', '2026-02-02'],
    ['Nodes', 'count', 'number', 'min', 'max', null, '1', '2'],
    ['Price', 'price', 'text', 'min', 'max', 'decimal', '1.5', '2.5']
  ])('takes the two ends of %s, each keeping the other', (label, key, kind, low, high, mode, first, second) => {
    const onFilter = mount({ [key]: { from: first, to: second } })
    const from = field(`${label} ${low}`)
    const to = field(`${label} ${high}`)

    for (const [input, word, value] of [
      [from, low, first],
      [to, high, second]
    ] as const) {
      expect(input).toHaveValue(kind === 'number' ? Number(value) : value)
      expect(input).toHaveAttribute('type', kind)
      expect(input).toHaveAttribute('placeholder', word)
      expect(input).toHaveAttribute('title', `Filter ${label} ${word}`)
      expect(input.getAttribute('inputmode')).toBe(mode)
    }
    fireEvent.change(from, { target: { value: '' } })
    expect(onFilter).toHaveBeenLastCalledWith(key, { from: '', to: second })
    fireEvent.change(to, { target: { value: '' } })
    expect(onFilter).toHaveBeenLastCalledWith(key, { from: first, to: '' })
  })
})
