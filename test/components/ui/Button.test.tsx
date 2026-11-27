import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/ui/Button'

describe('Button', () => {
  it('is a primary button by default', () => {
    render(<Button>Save</Button>)

    expect(screen.getByRole('button', { name: 'Save' })).toMatchSnapshot()
  })

  it('has a ghost look', () => {
    render(<Button variant="ghost">Cancel</Button>)

    expect(screen.getByRole('button', { name: 'Cancel' })).toMatchSnapshot()
  })

  // HTML's default is `submit`, which makes every unmarked button inside a form submit it.
  it('does not submit a form unless it is told to', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault()
    })
    render(
      <form onSubmit={onSubmit}>
        <Button>Show password</Button>
        <Button type="submit">Log in</Button>
      </form>
    )

    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute('type', 'button')

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('passes its props to the element and calls its handler', () => {
    const onClick = vi.fn()
    render(
      <Button disabled={false} onClick={onClick} aria-label="Save changes">
        Save
      </Button>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call its handler while disabled', () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>
    )

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).not.toHaveBeenCalled()
  })

  // Radix's Slot: the button's look and props go to the one child, and no `<button>` of its own is rendered, so a link
  // that looks like a button stays a link.
  it('lends its look to its child with asChild, and renders no button of its own', () => {
    render(
      <Button asChild>
        <a href="/somewhere">Go</a>
      </Button>
    )

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go' })).toMatchSnapshot()
    // An `<a>` has no type: forcing `type="button"` onto it would be a stray attribute.
    expect(screen.getByRole('link', { name: 'Go' })).not.toHaveAttribute('type')
  })

  it('gives its child the ghost look too', () => {
    render(
      <Button asChild variant="ghost">
        <a href="/somewhere">Go</a>
      </Button>
    )

    expect(screen.getByRole('link', { name: 'Go' })).toMatchSnapshot()
  })
})
