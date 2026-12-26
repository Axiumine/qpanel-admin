import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { columnHelper } from '@/components/ui/DataTable'
import { PagedTable } from '@/components/ui/PagedTable'

import { press } from '../../helpers/forms'

interface Row {
  readonly id: string
  readonly name: string
}

const column = columnHelper<Row>()
const columns = column.columns([column.accessor('name', { header: 'Name' })])

const renderList = (list: { items: readonly Row[]; total: number } | undefined, page = 1) => {
  const onPageChange = vi.fn()
  const view = render(
    <PagedTable
      label="Things"
      columns={columns}
      list={list}
      sort={[]}
      sortFields={{ name: 'NAME' }}
      onSort={vi.fn()}
      filters={{}}
      values={{}}
      onFilter={vi.fn()}
      page={page}
      onPageChange={onPageChange}
      empty="No things found."
    />
  )

  return { ...view, onPageChange }
}

describe('PagedTable', () => {
  it('draws nothing until the service has answered', () => {
    const { container } = renderList(undefined)

    expect(container).toBeEmptyDOMElement()
  })

  it('draws the rows, and does not say that there are none', () => {
    renderList({ items: [{ id: '1', name: 'Alpha' }], total: 1 })

    expect(screen.getByRole('table', { name: 'Things' })).toHaveTextContent('Alpha')
    expect(screen.queryByText('No things found.')).not.toBeInTheDocument()
  })

  it('says that there are none under an empty table', () => {
    renderList({ items: [], total: 0 })

    expect(screen.getByRole('table', { name: 'Things' })).toBeInTheDocument()
    expect(screen.getByText('No things found.')).toHaveClass('text-sm text-ink-muted')
  })

  it('says nothing of emptiness of an empty page of a list that has rows', () => {
    renderList({ items: [], total: 25 }, 2)

    expect(screen.queryByText('No things found.')).not.toBeInTheDocument()
  })

  it('leads to the other pages of the list', () => {
    const { onPageChange } = renderList({ items: [{ id: '1', name: 'Alpha' }], total: 100 }, 2)

    press('Next page')

    expect(onPageChange).toHaveBeenCalledWith(3)
  })
})
