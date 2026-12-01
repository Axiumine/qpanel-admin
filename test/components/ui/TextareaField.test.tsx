import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TextareaField } from '@/components/ui/TextareaField'

import { expectOnLineOf } from '../../helpers/forms'

describe('TextareaField', () => {
  it('is a text area with a real label', () => {
    const { container } = render(<TextareaField label="Note" defaultValue="Hello" />)

    expect(screen.getByLabelText('Note')).toHaveValue('Hello')
    expect(screen.getByLabelText('Note').tagName).toBe('TEXTAREA')
    expect(screen.getByLabelText('Note')).toBeValid()
    expect(screen.getByLabelText('Note')).not.toHaveAccessibleDescription()
    expect(container).toMatchSnapshot()
  })

  it('says why it was refused, as an alert the field points to', () => {
    render(<TextareaField label="Note" error="Write something first." />)

    expect(screen.getByRole('alert')).toHaveTextContent('Write something first.')
    expect(screen.getByLabelText('Note')).toBeInvalid()
    expect(screen.getByLabelText('Note')).toHaveAccessibleDescription('Write something first.')
  })

  it('puts a control beside the text area, at the height of its first line, and the reason under both', () => {
    render(<TextareaField label="Note" error="Write something first." beside={<button type="button">Remove note</button>} />)

    const field = screen.getByLabelText('Note')
    const button = screen.getByRole('button', { name: 'Remove note' })
    expectOnLineOf(button, field)
    expect(button.parentElement).toHaveClass('items-start')
    expect(field.parentElement).toHaveClass('flex', 'min-w-0', 'flex-1', 'flex-col')
    expect(button.parentElement?.previousElementSibling).toHaveTextContent('Note')
    expect(button.parentElement?.nextElementSibling).toBe(screen.getByRole('alert'))
  })

  it('has no line of its own for a control it was not given', () => {
    render(<TextareaField label="Note" />)

    expect(screen.getByLabelText('Note').previousElementSibling?.tagName).toBe('LABEL')
  })
})
