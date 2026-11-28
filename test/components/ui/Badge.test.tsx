import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { BadgeTone } from '@/components/ui/Badge'
import { Badge } from '@/components/ui/Badge'

describe('Badge', () => {
  it('is its words in a pill', () => {
    const { container } = render(<Badge tone="neutral">Staging</Badge>)

    expect(screen.getByText('Staging').tagName).toBe('SPAN')
    expect(container).toMatchSnapshot()
  })

  it.each([
    ['neutral', 'border-line'],
    ['brand', 'bg-brand'],
    ['warning', 'bg-warning'],
    ['danger', 'bg-danger']
  ] as readonly (readonly [BadgeTone, string])[])('is coloured for the tone %s', (tone, className) => {
    render(<Badge tone={tone}>Word</Badge>)

    expect(screen.getByText('Word')).toHaveClass(className)
  })

  it('does not wear another tone as well', () => {
    render(<Badge tone="danger">Word</Badge>)

    expect(screen.getByText('Word')).not.toHaveClass('bg-warning')
    expect(screen.getByText('Word')).not.toHaveClass('border-line')
  })
})
