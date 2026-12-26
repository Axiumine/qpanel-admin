import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

  // The bin that was confirmed goes with its row: a screen reader is told where the admin now is.
  it.each([
    ['gives the focus to the heading when the row goes after a confirmed delete', 'Delete thing', 'Things'],
    ['moves no focus when the row goes after a delete that was called off', 'Cancel deletion', null]
  ])('%s', async (_label, answer, heading) => {
    const page = (there: boolean) => (
      <main>
        <h1>Things</h1>
        {there ? <DeleteButton action="Delete thing" title="Delete?" description="It goes." onConfirm={vi.fn()} /> : null}
      </main>
    )
    const { rerender } = render(page(true))
    press('Delete thing')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: answer }))

    await act(async () => {
      rerender(page(false))
    })

    expect(document.activeElement).toBe(heading === null ? document.body : screen.getByRole('heading', { name: heading }))
  })

  // A refused delete leaves the row, and the dialog hands the focus back to the bin. A row that goes after the focus has left it, say
  // on another page of the list, has nothing to do with that delete.
  it('moves no focus when the row goes after the focus has left the bin of a delete that was refused', async () => {
    const page = (there: boolean) => (
      <main>
        <h1>Things</h1>
        {there ? <DeleteButton action="Delete thing" title="Delete?" description="It goes." onConfirm={vi.fn()} /> : null}
      </main>
    )
    const { rerender } = render(page(true))
    const bin = screen.getByRole('button', { name: 'Delete thing' })
    press('Delete thing')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete thing' }))
    await waitFor(() => {
      expect(document.activeElement).toBe(bin)
    })
    act(() => {
      bin.blur()
    })

    await act(async () => {
      rerender(page(false))
    })

    expect(document.activeElement).toBe(document.body)
  })

  // Another window or tab blurs the bin, which stays the focused element of the page: the admin has not moved.
  it('still gives the focus to the heading when the window was changed before the answer', async () => {
    const page = (there: boolean) => (
      <main>
        <h1>Things</h1>
        {there ? <DeleteButton action="Delete thing" title="Delete?" description="It goes." onConfirm={vi.fn()} /> : null}
      </main>
    )
    const { rerender } = render(page(true))
    const bin = screen.getByRole('button', { name: 'Delete thing' })
    press('Delete thing')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete thing' }))
    await waitFor(() => {
      expect(document.activeElement).toBe(bin)
    })
    // What a browser fires then: `focusout`, with the focus of the page where it was.
    fireEvent.focusOut(bin)

    await act(async () => {
      rerender(page(false))
    })

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Things' }))
  })
})
