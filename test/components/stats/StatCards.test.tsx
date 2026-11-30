import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StatCard, StatCards } from '@/components/stats/StatCards'

import { stubLocale } from '../../helpers/locale'

const values = () => screen.getAllByRole('definition').map((value) => value.textContent)

describe('StatCard', () => {
  it.each([
    ['en-GB', '1,234,567'],
    ['it-IT', '1.234.567']
  ])('writes a number the way of %s, and an amount as it comes', (locale, written) => {
    stubLocale(locale)

    render(
      <StatCards>
        <StatCard label="Domains">{1_234_567}</StatCard>
        <StatCard label="Revenue">€12.50 a year</StatCard>
      </StatCards>
    )

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Domains', 'Revenue'])
    expect(values()).toEqual([written, '€12.50 a year'])
  })
})
