import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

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
})
