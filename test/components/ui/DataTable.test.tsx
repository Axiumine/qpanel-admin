import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { columnHelper, DataTable } from '@/components/ui/DataTable'
import type { ColumnFilter, FilterValues } from '@/lists/filters'
import { DATE_FILTER, TEXT_FILTER } from '@/lists/filters'
import type { SortOrder } from '@/lists/sorting'

interface Thing {
  readonly id: string
  readonly name: string
  readonly day: string
  readonly left: string
}

type Field = 'NAME' | 'DAY'

const column = columnHelper<Thing>()
const columns = column.columns([
  column.accessor('name', { header: 'Name' }),
  column.accessor('day', { header: 'Day' }),
  column.accessor('left', { header: 'Time left' }),
  column.display({ id: 'actions', header: 'Actions', cell: () => 'Edit' })
])

const A: Thing = { id: 'thing-a', name: 'Alpha', day: '1', left: '2' }
const B: Thing = { id: 'thing-b', name: 'Beta', day: '3', left: '4' }

interface Filtering {
  readonly filters?: Readonly<Partial<Record<string, ColumnFilter>>>
  readonly values?: FilterValues
  readonly onFilter?: (column: string, value: unknown) => void
}

const table = (
  rows: readonly Thing[],
  sort: SortOrder<Field> = [],
  onSort = vi.fn(),
  { filters = {}, values = {}, onFilter = vi.fn() }: Filtering = {}
) => (
  <DataTable<Thing, Field>
    label="Things"
    columns={columns}
    rows={rows}
    sort={sort}
    sortFields={{ name: 'NAME', day: 'DAY', left: 'DAY' }}
    onSort={onSort}
    filters={filters}
    values={values}
    onFilter={onFilter}
  />
)

const headers = () => within(screen.getByRole('table', { name: 'Things' })).getAllByRole('columnheader')

/** The rows of the body, as the elements themselves. */
const bodyRows = () =>
  within(screen.getByRole('table', { name: 'Things' }))
    .getAllByRole('row')
    .slice(2)

describe('DataTable', () => {
  // The rows are named by the id the service gave them: a row that moves is the same element in its new place, with its own
  // state (a focused link, a dialog that is open) still on it. A row named by its place would be rewritten in place instead.
  it('keeps the element of a row that moves when the rows come in another order', () => {
    const { rerender } = render(table([A, B]))
    const [first, second] = bodyRows()

    rerender(table([B, A]))

    expect(bodyRows()[0]).toBe(second)
    expect(bodyRows()[1]).toBe(first)
    expect(bodyRows().map((row) => row.textContent)).toEqual(['Beta34Edit', 'Alpha12Edit'])
  })

  it('draws a row for each of the rows it is given, and a header for each column', () => {
    render(table([A, B]))

    // Every header that sorts shows arrows; the one of the buttons is for a screen reader alone.
    expect(headers().map((header) => header.textContent)).toEqual(['Name↕', 'Day↕', 'Time left↕', 'Actions'])
    expect(bodyRows().map((row) => row.textContent)).toEqual(['Alpha12Edit', 'Beta34Edit'])
  })

  // Stacked on a narrow box, a table says the column of each value by the cell itself (`styles.css`).
  it('names the column of each cell for the stacked layout, and none for the column of buttons', () => {
    render(table([A]))

    const cells = within(bodyRows()[0] as HTMLElement).getAllByRole('cell')
    expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual(['Name', 'Day', 'Time left', null])
    expect(screen.getByRole('table', { name: 'Things' })).toHaveClass('stacked')
  })

  it('offers a sort on the columns that have a field, and hides from the eye the header of the one of buttons', () => {
    render(table([A]))

    const [name, day, left, actions] = headers() as [HTMLElement, HTMLElement, HTMLElement, HTMLElement]
    for (const header of [name, day, left]) expect(within(header).getByRole('button')).toBeInTheDocument()
    expect(within(actions).queryByRole('button')).not.toBeInTheDocument()
    // Its words are for a screen reader: every header that is seen has its arrows.
    expect(actions.childElementCount).toBe(1)
    expect(actions.firstElementChild).toHaveClass('sr-only')
    expect(actions.firstElementChild).toHaveTextContent('Actions')
    expect(actions).toMatchSnapshot()
    expect(name).toMatchSnapshot()
  })

  it('asks for the sort a header says, keeping the other columns on a Shift+click', () => {
    const onSort = vi.fn()
    render(table([A], [{ field: 'DAY', direction: 'DESC' }], onSort))

    fireEvent.click(screen.getByRole('button', { name: 'Name' }))
    fireEvent.click(screen.getByRole('button', { name: 'Name' }), { shiftKey: true })

    expect(onSort.mock.calls).toEqual([
      [[{ field: 'NAME', direction: 'ASC' }]],
      [
        [
          { field: 'DAY', direction: 'DESC' },
          { field: 'NAME', direction: 'ASC' }
        ]
      ]
    ])
  })

  it('says the sort on every column of a field, with aria-sort on the first of them alone', () => {
    render(table([A], [{ field: 'DAY', direction: 'ASC' }]))

    const [name, day, left] = headers() as [HTMLElement, HTMLElement, HTMLElement]
    expect(day).toHaveAttribute('aria-sort', 'ascending')
    expect(left).not.toHaveAttribute('aria-sort')
    expect(name).not.toHaveAttribute('aria-sort')
    expect(within(day).getByRole('button')).toHaveAccessibleName('Day, sorted ascending')
    expect(within(left).getByRole('button')).toHaveAccessibleName('Time left, sorted ascending')
  })

  // A page builds its columns as it renders: a cell mounted as a component of its own function would be a new one each time, and the
  // focus on its button would be lost (a refused delete).
  it('keeps the element of a cell, and the focus on it, when the columns are built again', () => {
    const fresh = () => (
      <DataTable<Thing, Field>
        label="Things"
        columns={column.columns([
          column.display({ id: 'actions', header: 'Actions', cell: () => <button type="button">Bin</button> })
        ])}
        rows={[A]}
        sort={[]}
        sortFields={{}}
        onSort={vi.fn()}
        filters={{}}
        values={{}}
        onFilter={vi.fn()}
      />
    )
    const { rerender } = render(fresh())
    const button = screen.getByRole('button', { name: 'Bin' })
    button.focus()

    rerender(fresh())

    expect(screen.getByRole('button', { name: 'Bin' })).toBe(button)
    expect(document.activeElement).toBe(button)
  })

  it('writes a cell that is given as words', () => {
    render(
      <DataTable<Thing, Field>
        label="Things"
        columns={column.columns([column.display({ id: 'actions', header: 'Actions', cell: 'Nothing to do' })])}
        rows={[A]}
        sort={[]}
        sortFields={{}}
        onSort={vi.fn()}
        filters={{}}
        values={{}}
        onFilter={vi.fn()}
      />
    )

    expect(bodyRows().map((row) => row.textContent)).toEqual(['Nothing to do'])
  })

  it('has a filter under the header of each column it is given one for, named after it', () => {
    const onFilter = vi.fn()
    render(table([A], [], vi.fn(), { filters: { name: TEXT_FILTER, day: DATE_FILTER }, values: { name: 'al' }, onFilter }))

    expect(screen.getByLabelText('Filter Name')).toHaveValue('al')
    expect(screen.getByLabelText('Filter Day from')).toHaveValue('')
    expect(screen.queryByLabelText('Filter Time left')).not.toBeInTheDocument()
    const filters = screen.getByRole('table', { name: 'Things' }).querySelectorAll('thead tr.filters > td')
    expect([...filters].map((cell) => cell.getAttribute('data-label'))).toEqual(['Filter Name', 'Filter Day', null, null])

    fireEvent.change(screen.getByLabelText('Filter Name'), { target: { value: 'be' } })

    expect(onFilter).toHaveBeenCalledWith('name', 'be')
  })
})
