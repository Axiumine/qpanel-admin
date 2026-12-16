import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { MASKED_ATTRIBUTE, PasswordField } from '@/components/ui/PasswordField'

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

  // A browser's password manager offers to save and fill a password input. A credential kept for another system is not this app's.
  describe('a stored credential', () => {
    /** Makes `CSS.supports('-webkit-text-security', ...)` answer as a browser that can, or cannot, draw text as dots. */
    const browser = (canMask: boolean) => {
      const supports = vi.fn((property: string) => canMask && property === '-webkit-text-security')

      vi.stubGlobal('CSS', { supports })

      return supports
    }
    const input = () => screen.getByLabelText('Secret')

    it('is a text input drawn as dots where the browser can, so no password manager takes it for a password', () => {
      const supports = browser(true)
      render(<PasswordField label="Secret" subject="secret" stored autoComplete="new-password" />)

      expect(supports).toHaveBeenCalledWith('-webkit-text-security', 'disc')
      expect(input()).toHaveAttribute('type', 'text')
      expect(input()).toHaveAttribute(MASKED_ATTRIBUTE, '')
    })

    it('says to every common password manager that the field is none of theirs, and that the browser may not complete it', () => {
      browser(true)
      render(<PasswordField label="Secret" subject="secret" stored autoComplete="new-password" />)

      expect(input()).toHaveAttribute('autocomplete', 'off')
      expect(input()).toHaveAttribute('data-1p-ignore', 'true')
      expect(input()).toHaveAttribute('data-lpignore', 'true')
      expect(input()).toHaveAttribute('data-bwignore', 'true')
      expect(input()).toHaveAttribute('data-form-type', 'other')
    })

    it('is shown in clear without the mask, and masked again when it is hidden', () => {
      browser(true)
      render(<PasswordField label="Secret" subject="secret" stored />)

      press('Show secret')
      expect(input()).toHaveAttribute('type', 'text')
      expect(input()).not.toHaveAttribute(MASKED_ATTRIBUTE)

      press('Hide secret')
      expect(input()).toHaveAttribute('type', 'text')
      expect(input()).toHaveAttribute(MASKED_ATTRIBUTE, '')
    })

    // Text in clear is worse than a manager's offer to save it: where the browser cannot draw dots, the field stays a password input.
    it('stays a password input where the browser cannot draw text as dots, with the hints all the same', () => {
      browser(false)
      render(<PasswordField label="Secret" subject="secret" stored />)

      expect(input()).toHaveAttribute('type', 'password')
      expect(input()).not.toHaveAttribute(MASKED_ATTRIBUTE)
      expect(input()).toHaveAttribute('data-1p-ignore', 'true')
      expect(input()).toHaveAttribute('autocomplete', 'off')
    })

    it('stays a password input where the browser has no CSS object at all', () => {
      vi.stubGlobal('CSS', undefined)
      render(<PasswordField label="Secret" subject="secret" stored />)

      expect(input()).toHaveAttribute('type', 'password')
    })

    it('leaves a password of this app a password input, with the autocomplete it was given and no hint', () => {
      browser(true)
      render(<PasswordField label="Secret" subject="secret" autoComplete="current-password" />)

      expect(input()).toHaveAttribute('type', 'password')
      expect(input()).toHaveAttribute('autocomplete', 'current-password')
      expect(input()).not.toHaveAttribute(MASKED_ATTRIBUTE)
      for (const hint of ['data-1p-ignore', 'data-lpignore', 'data-bwignore', 'data-form-type']) {
        expect(input()).not.toHaveAttribute(hint)
      }
    })

    it('still never lets the browser check or change the text', () => {
      browser(true)
      render(<PasswordField label="Secret" subject="secret" stored />)

      expect(input()).toHaveAttribute('spellcheck', 'false')
      expect(input()).toHaveAttribute('autocapitalize', 'none')
      expect(input()).toHaveAttribute('autocorrect', 'off')
    })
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
