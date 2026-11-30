import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { EXPIRING_DAYS_MAX, ExpiryFilter } from '@/components/domains/ExpiryFilter'
import { IconFilter } from '@/components/ui/icons'

import { fill, press } from '../../helpers/forms'
import { expectIconButton } from '../../helpers/icons'

const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed')

describe('ExpiryFilter', () => {
  it('offers three presets, a number field, a button that applies it and "Any time", with "Any time" on at first', () => {
    const { container } = render(<ExpiryFilter value={null} onChange={vi.fn()} />)

    expect(screen.getByRole('form', { name: 'Expiring within' })).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent)).toEqual([
      '30 days',
      '60 days',
      '90 days',
      'Apply expiry filter',
      'Any time'
    ])
    expect(screen.getByLabelText('Days')).toHaveValue('')
    expect([pressed('30 days'), pressed('60 days'), pressed('90 days'), pressed('Any time')]).toEqual([
      'false',
      'false',
      'false',
      'true'
    ])
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('button', { name: 'Apply expiry filter' }), 'Apply expiry filter', IconFilter, 'primary')
  })

  it('shows the look-ahead it is given: a preset is pressed, and the number field says it', () => {
    render(<ExpiryFilter value={60} onChange={vi.fn()} />)

    expect([pressed('30 days'), pressed('60 days'), pressed('90 days'), pressed('Any time')]).toEqual([
      'false',
      'true',
      'false',
      'false'
    ])
    expect(screen.getByLabelText('Days')).toHaveValue('60')
  })

  it('shows a look-ahead that is no preset in the number field, and presses none', () => {
    render(<ExpiryFilter value={45} onChange={vi.fn()} />)

    expect([pressed('30 days'), pressed('60 days'), pressed('90 days'), pressed('Any time')]).toEqual([
      'false',
      'false',
      'false',
      'false'
    ])
    expect(screen.getByLabelText('Days')).toHaveValue('45')
  })

  it.each([[30], [60], [90]])('asks for %i days at once when its preset is pressed, and writes it in the field', (days) => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    press(`${String(days)} days`)

    expect(onChange.mock.calls).toEqual([[days]])
    expect(screen.getByLabelText('Days')).toHaveValue(String(days))
  })

  it('asks for the number when it is sent, and not while it is typed', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    fill('Days', '45')
    expect(onChange).not.toHaveBeenCalled()

    press('Apply expiry filter')

    expect(onChange.mock.calls).toEqual([[45]])
  })

  it('sends the form with Enter too, without leaving the page', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    fill('Days', '7')
    const submit = new Event('submit', { bubbles: true, cancelable: true })
    screen.getByLabelText('Days').closest('form')?.dispatchEvent(submit)

    expect(submit.defaultPrevented).toBe(true)
    expect(onChange.mock.calls).toEqual([[7]])
  })

  it('takes the two ends: 0 days, and 3650', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    fill('Days', ' 0 ')
    press('Apply expiry filter')
    fill('Days', String(EXPIRING_DAYS_MAX))
    press('Apply expiry filter')

    expect(EXPIRING_DAYS_MAX).toBe(3650)
    expect(onChange.mock.calls).toEqual([[0], [3650]])
  })

  it.each(['3651', '-1', '1.5', '1e2', 'soon', '99999999999999999999'])(
    'refuses "%s", says why, and asks for nothing',
    (text) => {
      const onChange = vi.fn()
      render(<ExpiryFilter value={null} onChange={onChange} />)

      fill('Days', text)
      press('Apply expiry filter')

      expect(screen.getByRole('alert')).toHaveTextContent('Enter a whole number of days, 0 to 3650.')
      expect(screen.getByLabelText('Days')).toBeInvalid()
      expect(screen.getByLabelText('Days')).toHaveAccessibleDescription('Enter a whole number of days, 0 to 3650.')
      expect(onChange).not.toHaveBeenCalled()
    }
  )

  it('takes the sentence back when a number is sent that is right, or a preset is pressed', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    fill('Days', 'x')
    press('Apply expiry filter')
    fill('Days', '10')
    press('Apply expiry filter')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Days')).toBeValid()

    fill('Days', 'x')
    press('Apply expiry filter')
    press('90 days')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('is "any time" again when "Any time" is pressed, or the field is sent empty', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={30} onChange={onChange} />)

    press('Any time')
    expect(screen.getByLabelText('Days')).toHaveValue('')

    fill('Days', '15')
    fill('Days', '   ')
    press('Apply expiry filter')

    expect(onChange.mock.calls).toEqual([[null], [null]])
  })

  it('does not ask the page again for a number it was not given', () => {
    const onChange = vi.fn()
    render(<ExpiryFilter value={null} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Days'), { target: { value: '12' } })

    expect(onChange).not.toHaveBeenCalled()
  })
})
