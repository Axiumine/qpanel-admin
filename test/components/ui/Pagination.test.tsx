import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { IconChevronLeft, IconChevronRight } from '@/components/ui/icons'
import { Pagination } from '@/components/ui/Pagination'

import { expectIconButton, expectOff, expectOn } from '../../helpers/icons'

describe('Pagination', () => {
  it('names the rows on the page and disables the arrow that has nowhere to go', () => {
    const { container } = render(<Pagination page={1} shown={25} total={60} onPageChange={vi.fn()} />)

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.getByText('1–25 of 60')).toBeInTheDocument()
    expectOff(screen.getByRole('button', { name: 'Previous page' }))
    expectOn(screen.getByRole('button', { name: 'Next page' }))
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('button', { name: 'Previous page' }), 'Previous page', IconChevronLeft)
    expectIconButton(screen.getByRole('button', { name: 'Next page' }), 'Next page', IconChevronRight)
  })

  it('asks for the page before and the page after', () => {
    const onPageChange = vi.fn()
    render(<Pagination page={2} shown={25} total={80} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))

    expect(onPageChange.mock.calls).toEqual([[1], [3]])
  })

  it('disables Next on the last page', () => {
    render(<Pagination page={3} shown={10} total={60} onPageChange={vi.fn()} />)

    expect(screen.getByText('51–60 of 60')).toBeInTheDocument()
    expectOn(screen.getByRole('button', { name: 'Previous page' }))
    expectOff(screen.getByRole('button', { name: 'Next page' }))
  })

  // Every row of the last page can be deleted: the page asked for has none then, and nothing on it leads back.
  it.each([
    [2, 25, 1],
    [3, 50, 2],
    [2, 0, 1]
  ])('asks, on page %i of %i rows, for page %i, the last that has some', (page, total, last) => {
    const onPageChange = vi.fn()
    render(<Pagination page={page} shown={0} total={total} onPageChange={onPageChange} />)

    expect(onPageChange.mock.calls).toEqual([[last]])
  })

  it.each([
    [2, 1, 26],
    [1, 0, 0]
  ])('stays on page %i, which shows %i of %i rows', (page, shown, total) => {
    const onPageChange = vi.fn()
    render(<Pagination page={page} shown={shown} total={total} onPageChange={onPageChange} />)

    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('moves back when the rows of the page it is on go', () => {
    const onPageChange = vi.fn()
    const { rerender } = render(<Pagination page={2} shown={1} total={26} onPageChange={onPageChange} />)

    rerender(<Pagination page={2} shown={0} total={25} onPageChange={onPageChange} />)

    expect(onPageChange.mock.calls).toEqual([[1]])
  })

  // While the last page that has rows is on its way, the page shown is still the empty one.
  it('says no range for an empty page of a list that has rows', () => {
    render(<Pagination page={1} shown={0} total={25} onPageChange={vi.fn()} />)

    expect(screen.getByRole('navigation', { name: 'Pagination' }).querySelector('p')).toBeEmptyDOMElement()
  })

  it('says the range of a list with no rows at all', () => {
    render(<Pagination page={1} shown={0} total={0} onPageChange={vi.fn()} />)

    expect(screen.getByText('0–0 of 0')).toBeInTheDocument()
  })
})
