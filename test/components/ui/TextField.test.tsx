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

describe('the warning of a TextField', () => {
  it('is said under the help, and both describe the input, which stays valid', () => {
    render(<TextField label="VAT number" hint="Optional." warning="It does not look right." />)

    const input = screen.getByLabelText('VAT number')
    expect(input).toHaveAccessibleDescription('Optional. It does not look right.')
    expect(input).toHaveAttribute('aria-invalid', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('It does not look right.')
    expect(screen.getByRole('status')).toHaveAttribute('class', 'border-l-4 border-warning pl-2 text-xs')
  })

  it('describes the input alone when there is nothing else to say', () => {
    render(<TextField label="VAT number" warning="It does not look right." />)

    expect(screen.getByLabelText('VAT number').getAttribute('aria-describedby')).toBe(screen.getByRole('status').id)
  })

  it('leaves no trace when there is none', () => {
    render(<TextField label="VAT number" />)

    expect(screen.getByLabelText('VAT number')).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
