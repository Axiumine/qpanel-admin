import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconTrash, IconX } from '@/components/ui/icons'

import { press } from '../../helpers/forms'
import { expectIconButton, expectOn, expectWordButton, tooltipOf } from '../../helpers/icons'

const renderDialog = (onConfirm = vi.fn()) => {
  const { container } = render(
    <ConfirmDialog
      trigger={<Button variant="ghost">Delete</Button>}
      title="Delete the thing?"
      description="It cannot be brought back."
      confirmText="Delete"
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

  it('closes with a cross at the top right corner, and confirms with a button of an icon and a word', () => {
    renderDialog()
    press('Delete')
    const dialog = screen.getByRole('alertdialog')
    const cross = within(dialog).getByRole('button', { name: 'Cancel deletion' })

    expectIconButton(cross, 'Cancel deletion', IconX, 'bare')
    expect(cross.parentElement).toHaveClass('absolute', 'top-2', 'right-2')
    expectWordButton(within(dialog).getByRole('button', { name: 'Delete it' }), 'Delete', IconTrash)
  })

  it('has the cross and the confirming button and no other, the cross first', () => {
    renderDialog()
    press('Delete')

    const buttons = within(screen.getByRole('alertdialog')).getAllByRole('button')

    expect(buttons.map((button) => button.getAttribute('aria-label'))).toStrictEqual(['Cancel deletion', 'Delete it'])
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

  it('keeps the tooltip of its cross closed when it opens, until the admin moves the focus there', () => {
    renderDialog()

    press('Delete')

    const cross = screen.getByRole('button', { name: 'Cancel deletion' })
    expect(cross).toHaveFocus()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(tooltipOf(cross)).toBe('Cancel deletion')
  })

  it('keeps it closed again the next time it opens', () => {
    renderDialog()
    press('Delete')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel deletion' }))

    press('Delete')

    expect(screen.getByRole('button', { name: 'Cancel deletion' })).toHaveFocus()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('does not make its button red for an action that destroys nothing', () => {
    render(
      <ConfirmDialog
        trigger={<Button>Sign out</Button>}
        title="Sign out?"
        description="Every session ends."
        confirmText="Sign out"
        confirmLabel="Sign out now"
        confirmIcon={<IconTrash />}
        destroys={false}
        cancelLabel="Stay"
        onConfirm={vi.fn()}
      />
    )
    press('Sign out')

    expectWordButton(screen.getByRole('button', { name: 'Sign out now' }), 'Sign out', IconTrash, 'primary')
  })

  // A button with a tooltip open gives it the Escape too: one press must be enough for both.
  it('closes on Escape without confirming, at the first press while a tooltip is open', () => {
    const { onConfirm } = renderDialog()
    press('Delete')
    const cross = screen.getByRole('button', { name: 'Cancel deletion' })
    act(() => {
      cross.blur()
      cross.focus()
    })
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
        confirmText="Delete"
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
