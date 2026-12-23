import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { IconRetry } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'

import { expectIconButton } from '../../helpers/icons'

const page = (failed: boolean, onRetry = vi.fn()) => (
  <main>
    <h1>Things</h1>
    {failed ? <LoadFailure message="The things could not be read." onRetry={onRetry} /> : <p>Read.</p>}
  </main>
)

const button = () => screen.getByRole('button', { name: 'Try again' })

describe('LoadFailure', () => {
  it('says why, with a button to ask again that sends nothing of the press along', () => {
    const onRetry = vi.fn()
    render(page(true, onRetry))

    expect(screen.getByRole('alert')).toHaveTextContent('The things could not be read.')
    expectIconButton(button(), 'Try again', IconRetry)
    expect(onRetry).not.toHaveBeenCalled()

    fireEvent.click(button())

    expect(onRetry.mock.calls).toEqual([[]])
  })

  it('gives the focus to the heading once the list is read', async () => {
    const { rerender } = render(page(true))
    act(() => {
      button().focus()
    })
    fireEvent.click(button())

    await act(async () => {
      rerender(page(false))
    })

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Things' }))
  })
})
