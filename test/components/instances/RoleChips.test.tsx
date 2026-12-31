import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { RoleChips } from '@/components/instances/RoleChips'

const items = () => within(screen.getByRole('list', { name: 'Roles of this account' })).getAllByRole('listitem')

describe('RoleChips', () => {
  it('lists the roles one after another, wrapping, with a warning for each one the catalogue does not know, and no button', () => {
    render(<RoleChips label="Roles of this account" roles={['read', 'mine']} unknown={['mine']} />)

    expect(items().map((item) => item.textContent)).toEqual(['read', 'mineNot in the catalogue'])
    expect(screen.getByRole('list', { name: 'Roles of this account' })).toHaveClass('flex-wrap')
    expect(screen.getByRole('list', { name: 'Roles of this account' })).not.toHaveClass('flex-col')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('removes the role whose button is pressed', () => {
    const onRemove = vi.fn()
    render(<RoleChips label="Roles of this account" roles={['read', 'mine']} unknown={[]} onRemove={onRemove} />)

    fireEvent.click(screen.getByRole('button', { name: 'Remove role mine' }))

    expect(onRemove.mock.calls).toEqual([[1]])
    expect(screen.queryByText('Not in the catalogue')).not.toBeInTheDocument()
  })
})
