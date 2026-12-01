import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'

import { expectOnLineOf } from '../../helpers/forms'

const remove = <button type="button">Remove token</button>

describe('TextField', () => {
  it('puts a control on the line of the input, in the middle of its height, and the help under both', () => {
    render(<TextField label="Token" hint="Optional." beside={remove} />)

    const input = screen.getByLabelText('Token')
    const button = screen.getByRole('button', { name: 'Remove token' })
    expectOnLineOf(button, input)
    expect(button.parentElement).toHaveClass('items-center')
    // The input takes what the control leaves of the line.
    expect(input.parentElement).toHaveClass('flex', 'min-w-0', 'flex-1', 'flex-col')
    expect(button.parentElement?.previousElementSibling).toHaveTextContent('Token')
    expect(button.parentElement?.nextElementSibling).toHaveTextContent('Optional.')
  })

  it('keeps a control that sits inside the input with it, and the other one after both', () => {
    render(<PasswordField label="Token" subject="token" beside={remove} />)

    const input = screen.getByLabelText('Token')
    const button = screen.getByRole('button', { name: 'Remove token' })
    expectOnLineOf(button, input)
    expect(input.parentElement).toContainElement(screen.getByRole('button', { name: 'Show token' }))
    expect(input.parentElement).not.toContainElement(button)
  })

  it('has no line of its own for a control it was not given', () => {
    render(<TextField label="Token" />)

    expect(screen.getByLabelText('Token').previousElementSibling?.tagName).toBe('LABEL')
  })
})
