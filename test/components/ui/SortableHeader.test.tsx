import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SORT_HINT, SortableHeader } from '@/components/ui/SortableHeader'
import type { SortOrder } from '@/lists/sorting'

import { tooltipOf } from '../../helpers/icons'

type Field = 'NAME' | 'CITY'

const open = (sort: SortOrder<Field>, props: { repeated?: boolean; className?: string } = {}) => {
  const onSort = vi.fn()
  render(
    <table>
      <thead>
        <tr>
          <SortableHeader<Field> field="NAME" sort={sort} onSort={onSort} {...props}>
            Name
          </SortableHeader>
        </tr>
      </thead>
    </table>
  )

  return { onSort, header: screen.getByRole('columnheader'), button: screen.getByRole('button') }
}

const NAME_UP = { field: 'NAME', direction: 'ASC' } as const
const NAME_DOWN = { field: 'NAME', direction: 'DESC' } as const
const CITY_UP = { field: 'CITY', direction: 'ASC' } as const

/** The arrow and the number the eye sees, which a screen reader is not told. */
const marks = (button: HTMLElement) => button.querySelector('[aria-hidden="true"]')?.textContent

describe('SortableHeader', () => {
  it('is a column header with a button of its words and arrows both ways, and says nothing of a sort it is not in', () => {
    const { header, button } = open([CITY_UP])

    expect(header).toMatchSnapshot()
    expect(header).toHaveAttribute('scope', 'col')
    expect(header).not.toHaveAttribute('aria-sort')
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveAccessibleName('Name')
    // The arrows are for the eye alone: the name of the button is the words.
    expect(button).toHaveTextContent(/^Name↕$/)
    expect(marks(button)).toBe('↕')
    expect(button.querySelector('[aria-hidden="true"]')).toHaveClass('text-ink-muted')
    expect(button.querySelector('sup')).toBeNull()
  })

  it('explains a click and a Shift+click in its tooltip', () => {
    const { button } = open([])

    expect(tooltipOf(button)).toBe(SORT_HINT)
    expect(SORT_HINT).toBe('Click to sort by this column only. Shift+click to add it to the sort, reverse it or drop it.')
    expect(button).not.toHaveAttribute('title')
  })

  it.each([
    ['ascending', NAME_UP, '▲'],
    ['descending', NAME_DOWN, '▼']
  ])('says it is sorted %s, in aria-sort, in its name and with an arrow, with no number', (direction, key, arrow) => {
    const { header, button } = open([key])

    expect(header).toHaveAttribute('aria-sort', direction)
    expect(button).toHaveAccessibleName(`Name, sorted ${direction}`)
    expect(marks(button)).toBe(arrow)
    expect(button).not.toHaveTextContent('↕')
    expect(button.querySelector('sup')).toBeNull()
  })

  it('says its place in a sort of several, and carries aria-sort when it is the first', () => {
    const { header, button } = open([NAME_DOWN, CITY_UP])

    expect(header).toMatchSnapshot()
    expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(button).toHaveAccessibleName('Name, sorted descending, priority 1 of 2')
    expect(marks(button)).toBe('▼1')
  })

  it('says its place without aria-sort when another column comes first', () => {
    const { header, button } = open([CITY_UP, NAME_UP])

    expect(header).not.toHaveAttribute('aria-sort')
    expect(button).toHaveAccessibleName('Name, sorted ascending, priority 2 of 2')
    expect(marks(button)).toBe('▲2')
  })

  it('leaves aria-sort to the column before it that sorts by the same field', () => {
    const { header, button } = open([NAME_UP], { repeated: true })

    expect(header).not.toHaveAttribute('aria-sort')
    expect(button).toHaveAccessibleName('Name, sorted ascending')
  })

  it('takes the classes of the cell it is given', () => {
    const { header } = open([], { className: 'border-b' })

    expect(header.className).toBe('border-b')
  })

  it('asks for a sort by its column alone on a click', () => {
    const { onSort, button } = open([CITY_UP])

    fireEvent.click(button)

    expect(onSort.mock.calls).toEqual([[[NAME_UP]]])
  })

  it('asks for its column to be added to the sort on a Shift+click', () => {
    const { onSort, button } = open([CITY_UP])

    fireEvent.click(button, { shiftKey: true })

    expect(onSort.mock.calls).toEqual([[[CITY_UP, NAME_UP]]])
  })
})
