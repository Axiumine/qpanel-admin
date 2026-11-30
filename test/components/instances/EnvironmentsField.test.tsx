import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { EnvironmentsField } from '@/components/instances/EnvironmentsField'

const group = () => screen.getByRole('group', { name: 'Environments' })
const boxes = () => within(group()).getAllByRole('checkbox') as HTMLInputElement[]

describe('EnvironmentsField', () => {
  it('is a group named "Environments" with a checkbox for each environment, in order, each named by its label', () => {
    render(<EnvironmentsField name="environments" />)

    expect(boxes().map((box) => [box.name, box.value])).toEqual([
      ['environments', 'DEVELOPMENT'],
      ['environments', 'TESTING'],
      ['environments', 'STAGING'],
      ['environments', 'PRODUCTION']
    ])
    expect(screen.getByLabelText('Development')).toBe(boxes()[0])
    expect(screen.getByLabelText('Testing')).toBe(boxes()[1])
    expect(screen.getByLabelText('Staging')).toBe(boxes()[2])
    expect(screen.getByLabelText('Production')).toBe(boxes()[3])
  })

  it('says what to choose, calmly, while nothing is wrong', () => {
    const { container } = render(<EnvironmentsField name="environments" />)

    expect(group()).toHaveAccessibleDescription('Choose every environment the instance serves.')
    expect(screen.getByText('Choose every environment the instance serves.')).toHaveClass('text-xs', 'text-ink-muted')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    for (const box of boxes()) expect(box).toHaveAttribute('aria-invalid', 'false')
    expect(container).toMatchSnapshot()
  })

  it('puts the error in the place of the hint, announced, and marks every box invalid', () => {
    const { container } = render(<EnvironmentsField name="environments" error="Choose at least one environment." />)

    expect(group()).toHaveAccessibleDescription('Choose at least one environment.')
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one environment.')
    expect(screen.getByRole('alert')).toHaveClass('text-xs', 'text-danger')
    expect(screen.queryByText('Choose every environment the instance serves.')).not.toBeInTheDocument()
    for (const box of boxes()) expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(container).toMatchSnapshot()
  })

  it('hands the other props to every box', () => {
    const onChange = vi.fn()
    render(<EnvironmentsField name="environments" onChange={onChange} />)

    for (const box of boxes()) fireEvent.click(box)

    expect(onChange).toHaveBeenCalledTimes(4)
  })
})
