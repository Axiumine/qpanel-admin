import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RecordDates } from '@/components/ui/RecordDates'

describe('RecordDates', () => {
  it('says the day a record was made and the day it was last changed', () => {
    const { container } = render(<RecordDates createdAt="2026-01-02T10:00:00.000Z" updatedAt="2026-03-04T10:00:00.000Z" />)

    expect(container).toHaveTextContent('Created 02/01/2026. Last changed 04/03/2026.')
  })
})
