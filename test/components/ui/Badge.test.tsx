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

  it('keeps its words on one line, unless they may wrap in a narrow table', () => {
    render(
      <>
        <Badge tone="neutral">Kept</Badge>
        <Badge tone="neutral" wraps>
          Wrapped
        </Badge>
      </>
    )

    expect(screen.getByText('Kept')).toHaveClass('whitespace-nowrap', 'border-line')
    expect(screen.getByText('Kept')).not.toHaveClass('@max-3xl:whitespace-normal')
    // On two lines or more it is a box with round corners: a pill that high would cut its words.
    expect(screen.getByText('Wrapped')).toHaveClass('@max-3xl:whitespace-normal', '@max-3xl:rounded-box', 'border-line')
  })

  it('does not wear another tone as well', () => {
    render(<Badge tone="danger">Word</Badge>)

    expect(screen.getByText('Word')).not.toHaveClass('bg-warning')
    expect(screen.getByText('Word')).not.toHaveClass('border-line')
  })
})
