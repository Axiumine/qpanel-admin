import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconTrash, IconX } from '@/components/ui/icons'

import { press } from '../../helpers/forms'
import { expectIconButton, expectOn } from '../../helpers/icons'

const renderDialog = (onConfirm = vi.fn()) => {
  const { container } = render(
    <ConfirmDialog
      trigger={<Button variant="ghost">Delete</Button>}
      title="Delete the thing?"
      description="It cannot be brought back."
      confirmLabel="Delete it"
      confirmIcon={<IconTrash />}
      cancelLabel="Cancel deletion"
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
    expect(within(dialog).getByRole('button', { name: 'Cancel deletion' })).toHaveFocus()
    expectOn(within(dialog).getByRole('button', { name: 'Delete it' }))
    expect(document.body).toMatchSnapshot()
  })

  it('answers with two icon buttons that say what each does, the one that confirms in the primary look', () => {
    renderDialog()
    press('Delete')
    const dialog = screen.getByRole('alertdialog')

    expectIconButton(within(dialog).getByRole('button', { name: 'Cancel deletion' }), 'Cancel deletion', IconX)
    expectIconButton(within(dialog).getByRole('button', { name: 'Delete it' }), 'Delete it', IconTrash, 'primary')
  })

  it('does nothing when it is only opened', () => {
    const { onConfirm } = renderDialog()

    press('Delete')

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('closes on its cancel button without confirming', () => {
    const { onConfirm } = renderDialog()
    press('Delete')

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel deletion' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  // The focused button shows its tooltip, which is closed by Escape too: one press must be enough for both.
  it('closes on Escape without confirming, at the first press while a tooltip is open', () => {
    const { onConfirm } = renderDialog()
    press('Delete')
    expect(screen.getByRole('tooltip')).toHaveTextContent('Cancel deletion')

    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel deletion' }), { key: 'Escape' })

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it.each(['Enter', 'Tab', 'a'])('stays open on the %s key', (key) => {
    renderDialog()
    press('Delete')

    fireEvent.keyDown(screen.getByRole('button', { name: 'Cancel deletion' }), { key })

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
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
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel deletion' }))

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
        confirmIcon={<IconTrash />}
        cancelLabel="Cancel deletion"
        onConfirm={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
