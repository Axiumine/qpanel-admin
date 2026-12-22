import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconTrash } from '@/components/ui/icons'

import { press } from '../../helpers/forms'
import { expectIconButton, expectWordButton, tooltipOf } from '../../helpers/icons'

const renderButton = (more: { label?: string; tooltip?: string } = {}) => {
  const onConfirm = vi.fn()
  render(
    <DeleteButton action="Delete thing" title="Delete this thing?" description="It goes." onConfirm={onConfirm} {...more} />
  )

  return { onConfirm }
}

describe('DeleteButton', () => {
  it('is a red bin named after its action', () => {
    renderButton()

    expectIconButton(screen.getByRole('button', { name: 'Delete thing' }), 'Delete thing', IconTrash)
  })

  it('takes a name that says which one, and keeps the action in the tooltip', () => {
    renderButton({ label: 'Delete thing 4' })

    expectIconButton(screen.getByRole('button', { name: 'Delete thing 4' }), 'Delete thing', IconTrash)
  })

  it('takes a tooltip of its own', () => {
    renderButton({ label: 'Delete big thing 4', tooltip: 'Delete it' })

    expect(tooltipOf(screen.getByRole('button', { name: 'Delete big thing 4' }))).toBe('Delete it')
  })

  it('asks first, and runs only when the admin confirms', () => {
    const { onConfirm } = renderButton({ label: 'Delete thing 4' })

    press('Delete thing 4')
    const dialog = within(screen.getByRole('alertdialog'))

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Delete this thing?')
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('It goes.')
    expect(dialog.getByRole('button', { name: 'Cancel deletion' })).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    const confirm = dialog.getByRole('button', { name: 'Delete thing' })
    expectWordButton(confirm, 'Delete', IconTrash)
    fireEvent.click(confirm)

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
