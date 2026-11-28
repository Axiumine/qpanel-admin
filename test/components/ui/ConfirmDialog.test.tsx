import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

import { press } from '../../helpers/forms'

const renderDialog = (onConfirm = vi.fn()) => {
  const { container } = render(
    <ConfirmDialog
      trigger={<Button variant="ghost">Delete</Button>}
      title="Delete the thing?"
      description="It cannot be brought back."
      confirmLabel="Delete it"
      onConfirm={onConfirm}
    />
  )

  return { container, onConfirm }
}

describe('ConfirmDialog', () => {
  it('shows only its trigger until the trigger is pressed', () => {
    const { container } = renderDialog()

    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('asks, naming what it is about, and puts focus on the safe answer', () => {
    renderDialog()

    press('Delete')

    const dialog = screen.getByRole('alertdialog', { name: 'Delete the thing?' })
    expect(dialog).toHaveAccessibleDescription('It cannot be brought back.')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(within(dialog).getByRole('button', { name: 'Delete it' })).toBeEnabled()
    expect(document.body).toMatchSnapshot()
  })

  it('does nothing when it is only opened', () => {
    const { onConfirm } = renderDialog()

    press('Delete')

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('closes on "Cancel" without confirming', () => {
    const { onConfirm } = renderDialog()
    press('Delete')

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('closes on Escape without confirming', () => {
    const { onConfirm } = renderDialog()
    press('Delete')

    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('confirms once and closes on the confirm button', () => {
    const { onConfirm } = renderDialog()
    press('Delete')

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete it' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('can be opened again after it was cancelled, and asks again', () => {
    const { onConfirm } = renderDialog()
    press('Delete')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))

    press('Delete')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete it' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('does not open from a disabled trigger', () => {
    render(
      <ConfirmDialog
        trigger={<Button disabled>Delete</Button>}
        title="Delete the thing?"
        description="It cannot be brought back."
        confirmLabel="Delete it"
        onConfirm={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
