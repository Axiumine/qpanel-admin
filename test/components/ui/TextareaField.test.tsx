import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TextareaField } from '@/components/ui/TextareaField'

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
})
