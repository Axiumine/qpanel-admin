import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { DetailList, DetailsSection } from '@/components/ui/Details'

const LINES = [
  ['Host', 'web-1'],
  ['Notes', 'two\nlines']
] as const

const terms = () => screen.getAllByRole('term').map((term) => term.textContent)
const values = () => screen.getAllByRole('definition')

describe('DetailList', () => {
  it('writes each value under its label, in the order given', () => {
    render(<DetailList lines={LINES} />)

    expect(terms()).toEqual(['Host', 'Notes'])
    expect(values().map((value) => value.textContent)).toEqual(['web-1', 'two\nlines'])
  })

  it('keeps line breaks only when asked', () => {
    const { rerender } = render(<DetailList lines={LINES} />)
    for (const value of values()) expect(value).toHaveClass('text-sm break-words', { exact: true })

    rerender(<DetailList lines={LINES} keepsLines />)
    for (const value of values()) expect(value).toHaveClass('text-sm break-words whitespace-pre-wrap', { exact: true })
  })
})

describe('DetailsSection', () => {
  it('is a region named by its heading, with the values in it', () => {
    render(<DetailsSection title="Parameters" lines={LINES} keepsLines />)

    const section = screen.getByRole('region', { name: 'Parameters' })
    expect(screen.getByRole('heading', { level: 2, name: 'Parameters' })).toBeInTheDocument()
    expect(section).toContainElement(screen.getByText('web-1'))
    expect(screen.getByText('web-1')).toHaveClass('whitespace-pre-wrap')
  })
})
