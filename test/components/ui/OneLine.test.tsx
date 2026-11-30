import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { OneLine } from '@/components/ui/OneLine'

describe('OneLine', () => {
  it('writes the text on one line, cut to the room it is given, and whole in its tooltip', () => {
    render(<OneLine className="max-w-24">A text longer than its room</OneLine>)

    const text = screen.getByText('A text longer than its room')
    expect(text).toHaveAttribute('title', 'A text longer than its room')
    expect(text).toHaveAttribute('class', 'block truncate max-w-24')
  })

  it('takes no other look where none is asked: its box says how wide it is', () => {
    render(<OneLine>A text in a cell</OneLine>)

    expect(screen.getByText('A text in a cell')).toHaveAttribute('class', 'block truncate')
  })
})
