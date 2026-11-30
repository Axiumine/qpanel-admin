import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconTrash } from '@/components/ui/icons'

import { expectIconButton } from '../../helpers/icons'

describe('IconButton', () => {
  it('is a square ghost button named after the action and its item, which says the action on hover', () => {
    render(
      <IconButton label="Edit example.com" tooltip="Edit">
        <IconPen />
      </IconButton>
    )

    const button = screen.getByRole('button', { name: 'Edit example.com' })
    expectIconButton(button, 'Edit', IconPen)
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toMatchSnapshot()
  })

  it('has a danger look', () => {
    render(
      <IconButton variant="danger" label="Delete example.com" tooltip="Delete">
        <IconTrash />
      </IconButton>
    )

    expect(screen.getByRole('button', { name: 'Delete example.com' })).toMatchSnapshot()
  })

  it('passes its other props to the button and calls its handler', () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Edit example.com" tooltip="Edit" aria-expanded={false} onClick={onClick}>
        <IconPen />
      </IconButton>
    )

    const button = screen.getByRole('button', { name: 'Edit example.com' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call its handler while disabled', () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Edit example.com" tooltip="Edit" disabled onClick={onClick}>
        <IconPen />
      </IconButton>
    )

    expect(screen.getByRole('button', { name: 'Edit example.com' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Edit example.com' }))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('lends its look and its names to a link with asChild, and the link stays a link', () => {
    render(
      <IconButton asChild label="Edit example.com" tooltip="Edit">
        <a href="/somewhere">
          <IconPen />
        </a>
      </IconButton>
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Edit example.com' })
    expectIconButton(link, 'Edit', IconPen)
    expect(link).toHaveAttribute('href', '/somewhere')
    expect(link).not.toHaveAttribute('type')
  })

  // Radix gives its trigger props and a ref: the dialog opens from it, and focus goes back to it when the dialog closes.
  it('opens a confirm dialog and takes the focus back from it', async () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        trigger={
          <IconButton variant="danger" label="Delete example.com" tooltip="Delete">
            <IconTrash />
          </IconButton>
        }
        title="Delete the thing?"
        description="It cannot be brought back."
        confirmLabel="Delete it"
        onConfirm={onConfirm}
      />
    )
    const trigger = screen.getByRole('button', { name: 'Delete example.com' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')

    fireEvent.click(trigger)
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
