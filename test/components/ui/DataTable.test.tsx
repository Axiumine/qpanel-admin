import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { columnHelper, DataTable } from '@/components/ui/DataTable'

interface Thing {
  readonly id: string
  readonly name: string
}

const column = columnHelper<Thing>()
const columns = column.columns([column.accessor('name', { header: 'Name' })])

const A: Thing = { id: 'thing-a', name: 'Alpha' }
const B: Thing = { id: 'thing-b', name: 'Beta' }

const table = (rows: readonly Thing[]) => (
  <DataTable
    label="Things"
    columns={columns}
    rows={rows}
    sort={{ field: 'NAME', direction: 'ASC' }}
    sortFields={{}}
    onSort={vi.fn()}
  />
)

/** The rows of the body, as the elements themselves. */
const bodyRows = () =>
  within(screen.getByRole('table', { name: 'Things' }))
    .getAllByRole('row')
    .slice(1)

describe('DataTable', () => {
  // The rows are named by the id the service gave them: a row that moves is the same element in its new place, with its own
  // state (a focused link, a dialog that is open) still on it. A row named by its place would be rewritten in place instead.
  it('keeps the element of a row that moves when the rows come in another order', () => {
    const { rerender } = render(table([A, B]))
    const [first, second] = bodyRows()

    rerender(table([B, A]))

    expect(bodyRows()[0]).toBe(second)
    expect(bodyRows()[1]).toBe(first)
    expect(bodyRows().map((row) => row.textContent)).toEqual(['Beta', 'Alpha'])
  })

  it('draws a row for each of the rows it is given, and a header for each column', () => {
    render(table([A, B]))

    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument()
    expect(bodyRows().map((row) => row.textContent)).toEqual(['Alpha', 'Beta'])
  })
})
