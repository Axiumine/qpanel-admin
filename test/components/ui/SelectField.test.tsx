import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SelectField } from '@/components/ui/SelectField'

const options = (
  <>
    <option value="">None</option>
    <option value="a">Alpha</option>
  </>
)

describe('SelectField', () => {
  it('is a select with a real label and its options', () => {
    const { container } = render(
      <SelectField label="Registrar" defaultValue="a">
        {options}
      </SelectField>
    )

    expect(screen.getByLabelText('Registrar').tagName).toBe('SELECT')
    expect(screen.getByLabelText('Registrar')).toHaveValue('a')
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['None', 'Alpha'])
    expect(screen.getByLabelText('Registrar')).toBeValid()
    expect(screen.getByLabelText('Registrar')).not.toHaveAccessibleDescription()
    expect(container).toMatchSnapshot()
  })

  it('says its hint, which the field points to, and which is not an alert', () => {
    render(
      <SelectField label="Client" hint="Only the first 100 are listed.">
        {options}
      </SelectField>
    )

    expect(screen.getByLabelText('Client')).toHaveAccessibleDescription('Only the first 100 are listed.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Only the first 100 are listed.')).toHaveClass('text-xs', 'text-ink-muted')
    expect(screen.getByText('Only the first 100 are listed.')).not.toHaveClass('text-danger')
  })

  it('says why it was refused, as an alert the field points to, in place of its hint', () => {
    render(
      <SelectField label="Client" hint="A hint" error="Choose the client.">
        {options}
      </SelectField>
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Choose the client.')
    expect(screen.getByLabelText('Client')).toBeInvalid()
    expect(screen.getByLabelText('Client')).toHaveAccessibleDescription('Choose the client.')
    expect(screen.queryByText('A hint')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveClass('text-xs', 'text-danger')
    expect(screen.getByRole('alert')).not.toHaveClass('text-ink-muted')
  })
})
