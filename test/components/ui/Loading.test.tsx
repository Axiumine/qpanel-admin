import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Loading } from '@/components/ui/Loading'

describe('Loading', () => {
  it('says what is loading, as a status', () => {
    const { container } = render(<Loading label="Loading things…" />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading things…')
    expect(container).toMatchSnapshot()
  })
})
