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

  it('puts an icon before the label and the value of a line that has one, and before no other', () => {
    render(
      <DetailList
        lines={[
          ['CPUs', '8', <svg data-testid="icon" />],
          ['Disks', '512 GB']
        ]}
      />
    )

    const [cpus, disks] = screen.getAllByRole('term')
    expect(screen.getByTestId('icon').parentElement).toHaveClass('absolute top-1/2 left-0 -translate-y-1/2 [&>svg]:size-5', {
      exact: true
    })
    expect(cpus).toContainElement(screen.getByTestId('icon'))
    expect(cpus?.parentElement).toHaveClass('relative pl-8', { exact: true })
    expect(disks?.parentElement).not.toHaveAttribute('class')
    expect(disks?.querySelector('span')).toBeNull()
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

describe('DetailsSection', () => {
  it('pads its card, or with something at its side pads the values alone and keeps that flush', () => {
    const { rerender } = render(<DetailsSection title="Details" lines={LINES} />)
    const card = screen.getByRole('region', { name: 'Details' })

    expect(card).toHaveClass('rounded-box border border-line bg-surface p-6', { exact: true })

    rerender(<DetailsSection title="Details" lines={LINES} aside={<div data-testid="aside" />} />)

    expect(card).toHaveClass('rounded-box border border-line bg-surface flex flex-col overflow-hidden md:flex-row', {
      exact: true
    })
    expect(screen.getByTestId('aside').parentElement).toBe(card)
    expect(screen.getByRole('heading', { level: 2, name: 'Details' }).parentElement).toHaveClass('min-w-0 flex-1 p-6')
  })
})
