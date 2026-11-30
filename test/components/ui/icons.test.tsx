import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import * as icons from '@/components/ui/icons'

const ALL = Object.entries(icons)

describe('icons', () => {
  it.each(ALL)('draws %s', (_name, Icon) => {
    const { container } = render(<Icon />)

    expect(container).toMatchSnapshot()
  })

  // The button around an icon carries the name: an icon a screen reader announced, or the keyboard stopped on, would be read twice.
  it.each(ALL)('keeps %s from a screen reader and from the keyboard', (_name, Icon) => {
    const { container } = render(<Icon />)

    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
    expect(svg).toHaveAttribute('stroke', 'currentColor')
  })

  it('draws no two icons alike', () => {
    const drawings = ALL.map(([, Icon]) => render(<Icon />).container.innerHTML)

    expect(new Set(drawings).size).toBe(ALL.length)
  })
})
