import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RoleLine } from '@/components/instances/RoleLine'
import { IconWarning } from '@/components/ui/icons'

import { markupOf } from '../../helpers/icons'

const mount = (unknown: readonly string[]) =>
  render(<RoleLine label="Roles of app" roles={['read', 'mine']} unknown={unknown} />)

const list = () => screen.getByRole('list', { name: 'Roles of app' })
const items = () => within(list()).getAllByRole('listitem')

describe('RoleLine', () => {
  it('writes the roles on one line, which is cut where it is too long and said whole by its tooltip', () => {
    const { container } = mount([])

    expect(items().map((item) => item.textContent)).toEqual(['read', 'mine'])
    expect(list()).toHaveClass('truncate', 'relative')
    expect(list().parentElement).toHaveAttribute('title', 'read, mine')
    expect(screen.getByText('mine')).toHaveClass('border-line', 'bg-canvas')
    // No sign: the catalogue knows every one.
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.queryByText('Not in the catalogue')).not.toBeInTheDocument()
  })

  it('marks a role the catalogue does not know, in colour, in words and in the tooltip, with a sign in front of the line', () => {
    mount(['mine'])

    expect(items().map((item) => item.textContent)).toEqual(['read', 'mineNot in the catalogue'])
    expect(list().parentElement).toHaveAttribute('title', 'read, mine (not in the catalogue)')
    expect(screen.getByText('mine')).toHaveClass('border-warning', 'bg-warning')
    expect(screen.getByText('read')).toHaveClass('border-line', 'bg-canvas')
    expect(screen.getByText('Not in the catalogue')).toHaveClass('sr-only')
    // In front of the list, so that the cut of the line cannot hide it.
    // The sign keeps its size however narrow the line gets.
    expect(list().previousElementSibling).toHaveClass('shrink-0')
    expect(list().previousElementSibling?.innerHTML).toBe(markupOf(IconWarning))
  })
})
