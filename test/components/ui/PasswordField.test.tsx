import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { PasswordField } from '@/components/ui/PasswordField'

import { press } from '../../helpers/forms'
import { expectPasswordToggle, tooltipOf } from '../../helpers/icons'

describe('PasswordField', () => {
  it('starts hidden, with a toggle that names what it shows', () => {
    const { container } = render(<PasswordField label="Password" subject="password" />)

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(container).toMatchSnapshot()
    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle).not.toHaveAttribute('title')
    expect(tooltipOf(toggle)).toBe('Show password')
  })

  it('shows what was typed, and offers to hide it', () => {
    const { container } = render(<PasswordField label="Password" subject="password" />)

    press('Show password')

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
    expect(container).toMatchSnapshot()
    expect(tooltipOf(screen.getByRole('button', { name: 'Hide password' }))).toBe('Hide password')
  })

  it('shows the eye while hidden and the eye struck through while shown, each with its tooltip', () => {
    render(<PasswordField label="Password" subject="setup token" />)

    expectPasswordToggle(screen.getByLabelText('Password'), 'setup token')
  })

  it('hides it again', () => {
    render(<PasswordField label="Password" subject="password" />)

    press('Show password')
    press('Hide password')

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
  })

  // A browser may send the text it spell checks to its maker's service, and a shown password is a text field.
  it('never lets the browser check or change the text, shown or not', () => {
    render(<PasswordField label="Password" subject="password" />)
    const input = screen.getByLabelText('Password')

    for (const toggle of ['Show password', 'Hide password']) {
      expect(input).toHaveAttribute('spellcheck', 'false')
      expect(input).toHaveAttribute('autocapitalize', 'none')
      expect(input).toHaveAttribute('autocorrect', 'off')
      press(toggle)
    }
  })

  it('does not submit the form it is in', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault()
    })
    render(
      <form onSubmit={onSubmit}>
        <PasswordField label="Password" subject="password" />
      </form>
    )

    press('Show password')

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('passes its props to the input', () => {
    const onChange = vi.fn()
    render(<PasswordField label="Password" subject="password" error="Too short." onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(screen.getByLabelText('Password')).toBeInvalid()
    expect(screen.getByRole('alert')).toHaveTextContent('Too short.')
  })

  describe('how long it stays shown', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    /** Moves the clock, inside `act`, so that React renders what the timers did. */
    const wait = (ms: number) => {
      act(() => {
        vi.advanceTimersByTime(ms)
      })
    }
    const type = () => screen.getByLabelText('Password').getAttribute('type')

    it('hides the text again 30 seconds after it was shown, and not before', () => {
      render(<PasswordField label="Password" subject="password" />)
      press('Show password')

      wait(REVEAL_VISIBLE_MS - 1)
      expect(type()).toBe('text')

      wait(1)
      expect(type()).toBe('password')
      expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
      expect(REVEAL_VISIBLE_MS).toBe(30_000)
    })

    it('counts nothing while the text is hidden', () => {
      render(<PasswordField label="Password" subject="password" />)
      expect(vi.getTimerCount()).toBe(0)

      press('Show password')
      expect(vi.getTimerCount()).toBe(1)
      press('Hide password')

      expect(vi.getTimerCount()).toBe(0)
    })

    it('gives the next showing its full time after the text was hidden by hand', () => {
      render(<PasswordField label="Password" subject="password" />)
      press('Show password')
      wait(REVEAL_VISIBLE_MS - 1000)
      press('Hide password')
      wait(500)

      press('Show password')
      wait(REVEAL_VISIBLE_MS - 1)
      expect(type()).toBe('text')

      wait(1)
      expect(type()).toBe('password')
    })

    it('keeps its count while the field is drawn again', () => {
      const { rerender } = render(<PasswordField label="Password" subject="password" />)
      press('Show password')
      wait(REVEAL_VISIBLE_MS - 1000)

      rerender(<PasswordField label="Password" subject="password" error="Too short." />)
      wait(1000)

      expect(type()).toBe('password')
    })

    it('stops counting when the field goes', () => {
      const { unmount } = render(<PasswordField label="Password" subject="password" />)
      press('Show password')

      unmount()

      expect(vi.getTimerCount()).toBe(0)
    })
  })
})
