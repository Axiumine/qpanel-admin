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
})
