import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ExpiryBadge } from '@/components/domains/ExpiryBadge'

describe('ExpiryBadge', () => {
  it.each([
    [-3, 'Expired 3 days ago', 'bg-danger'],
    [0, 'Expires today', 'bg-warning'],
    [30, '30 days', 'bg-warning'],
    [31, '31 days', 'border-line']
  ])('shows %i days as "%s" in the colour %s', (days, text, className) => {
    render(<ExpiryBadge daysToExpiry={days} />)

    expect(screen.getByText(text)).toHaveClass(className)
  })

  it('lets its words take a second line in a narrow list', () => {
    render(<ExpiryBadge daysToExpiry={-60} />)

    expect(screen.getByText('Expired 60 days ago')).toHaveClass('@max-3xl:whitespace-normal')
  })

  it('wears one colour only', () => {
    render(<ExpiryBadge daysToExpiry={-1} />)

    expect(screen.getByText('Expired 1 day ago')).not.toHaveClass('bg-warning')
    expect(screen.getByText('Expired 1 day ago')).not.toHaveClass('border-line')
  })
})
