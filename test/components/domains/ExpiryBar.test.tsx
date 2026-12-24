import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ExpiryBar } from '@/components/domains/ExpiryBar'

describe('ExpiryBar', () => {
  it('fills the green part to the share of a year left, and says it', () => {
    render(<ExpiryBar daysToExpiry={73} />)

    const meter = screen.getByRole('meter', { name: 'Share of a year left' })

    expect(meter).toHaveAttribute('aria-valuemin', '0')
    expect(meter).toHaveAttribute('aria-valuemax', '100')
    expect(meter).toHaveAttribute('aria-valuenow', '20')
    expect(meter).toHaveAttribute('title', '20% of a year left')
    expect(meter.firstElementChild).toHaveClass('bg-success')
    expect(meter.firstElementChild).toHaveStyle({ width: '20%' })
  })
})
