import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'

import { expectIconButton, expectOff, expectOn, tooltipOf } from '../../helpers/icons'

/** Rests a mouse on the element for that long. */
const hover = (element: HTMLElement, milliseconds: number) => {
  fireEvent.pointerMove(element, { pointerType: 'mouse' })
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

const renderInDialog = (disabled: boolean) => {
  const onConfirm = vi.fn()
  render(
    <ConfirmDialog
      trigger={
        <IconButton variant="danger" label="Delete example.com" tooltip="Delete domain" disabled={disabled}>
          <IconTrash />
        </IconButton>
      }
      title="Delete the thing?"
      description="It cannot be brought back."
      confirmText="Delete"
      confirmLabel="Delete it"
      confirmIcon={<IconTrash />}
      cancelLabel="Cancel deletion"
      onConfirm={onConfirm}
    />
  )

  return { trigger: screen.getByRole('button', { name: 'Delete example.com' }), onConfirm }
}

describe('IconButton', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is a square ghost button named after the action and its item, with a tooltip that says the action', () => {
    render(
      <IconButton label="Edit domain example.com" tooltip="Edit domain">
        <IconPen />
      </IconButton>
    )

    const button = screen.getByRole('button', { name: 'Edit domain example.com' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    expect(button).toMatchSnapshot()
    expectIconButton(button, 'Edit domain', IconPen)
    expectOn(button)
    expect(button).toHaveAttribute('type', 'button')
  })

  it('says its name in the tooltip when it is given no other words', () => {
    render(
      <IconButton label="Add account">
        <IconPlus />
      </IconButton>
    )

    expect(tooltipOf(screen.getByRole('button', { name: 'Add account' }))).toBe('Add account')
  })

  it('shows the tooltip after the pointer has rested on it, at the end of the page, and ties it to the button', () => {
    vi.useFakeTimers()
    const { container } = render(
      <IconButton label="Add account">
        <IconPlus />
      </IconButton>
    )
    const button = screen.getByRole('button', { name: 'Add account' })

    hover(button, 299)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })

    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent('Add account')
    // Not inside the page's own box: a table that scrolls, or a dialog, would cut it off.
    expect(container).not.toContainElement(tooltip)
    expect(button).toHaveAttribute('aria-describedby', tooltip.id)
    expect(document.body).toMatchSnapshot()
  })

  it('shows the tooltip as soon as the keyboard reaches it, and takes it away when the keyboard leaves', () => {
    render(
      <IconButton label="Add account">
        <IconPlus />
      </IconButton>
    )
    const button = screen.getByRole('button', { name: 'Add account' })

    act(() => {
      button.focus()
    })
    expect(screen.getByRole('tooltip')).toHaveTextContent('Add account')

    act(() => {
      button.blur()
    })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('has a primary look', () => {
    render(
      <IconButton variant="primary" label="Add account">
        <IconPlus />
      </IconButton>
    )

    expectIconButton(screen.getByRole('button', { name: 'Add account' }), 'Add account', IconPlus, 'primary')
  })

  it('has a danger look', () => {
    render(
      <IconButton variant="danger" label="Delete domain example.com" tooltip="Delete domain">
        <IconTrash />
      </IconButton>
    )

    expect(screen.getByRole('button', { name: 'Delete domain example.com' })).toMatchSnapshot()
  })

  it('passes its other props to the button and calls its handler', () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Add account" aria-expanded={false} onClick={onClick}>
        <IconPlus />
      </IconButton>
    )

    const button = screen.getByRole('button', { name: 'Add account' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(fireEvent.click(button)).toBe(true)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call its handler while disabled, and says it is switched off', () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Add account" disabled onClick={onClick}>
        <IconPlus />
      </IconButton>
    )
    const button = screen.getByRole('button', { name: 'Add account' })

    expectOff(button)
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('still says what it does while disabled, to the keyboard and to the pointer', () => {
    vi.useFakeTimers()
    render(
      <IconButton label="Add account" disabled>
        <IconPlus />
      </IconButton>
    )
    const button = screen.getByRole('button', { name: 'Add account' })

    expect(tooltipOf(button)).toBe('Add account')
    hover(button, 300)

    expect(screen.getByRole('tooltip')).toHaveTextContent('Add account')
  })

  it.each([
    ['submits its form', false, 1],
    ['submits nothing while disabled', true, 0]
  ])('as a submit button %s', (_case, disabled, submitted) => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault()
    })
    render(
      <form onSubmit={onSubmit}>
        <IconButton type="submit" label="Save account" disabled={disabled}>
          <IconPlus />
        </IconButton>
      </form>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save account' }))

    expect(onSubmit).toHaveBeenCalledTimes(submitted)
  })

  it('lends its look, its name and its tooltip to a link with asChild, and the link stays a link', () => {
    render(
      <IconButton asChild label="Edit domain example.com" tooltip="Edit domain">
        <a href="/somewhere">
          <IconPen />
        </a>
      </IconButton>
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Edit domain example.com' })
    expectIconButton(link, 'Edit domain', IconPen)
    expectOn(link)
    expect(link).toHaveAttribute('href', '/somewhere')
    expect(link).not.toHaveAttribute('type')
  })

  // Radix gives its trigger props and a ref: the dialog opens from it, and focus goes back to it when the dialog closes.
  it('opens a confirm dialog and takes the focus back from it', async () => {
    const { trigger, onConfirm } = renderInDialog(false)
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    expectIconButton(trigger, 'Delete domain', IconTrash)

    fireEvent.click(trigger)
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel deletion' }))

    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('opens no confirm dialog while disabled', () => {
    const { trigger } = renderInDialog(true)

    fireEvent.click(trigger)

    expectOff(trigger)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
