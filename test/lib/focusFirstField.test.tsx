import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { focusFirstField } from '@/lib/focusFirstField'

const show = (content: React.ReactNode) => render(<div ref={focusFirstField}>{content}</div>)

describe('focusFirstField', () => {
  it('passes over what is not typed in, and a list, for the first text field', () => {
    show(
      <>
        <button type="button">Cancel</button>
        <input type="hidden" />
        <input type="checkbox" />
        <input type="radio" />
        <input type="file" />
        <select aria-label="Kind" />
        <input aria-label="Label" />
        <input aria-label="Address" />
      </>
    )

    expect(screen.getByLabelText('Label')).toHaveFocus()
  })

  it('takes a textarea that comes first', () => {
    show(
      <>
        <textarea aria-label="Notes" />
        <input aria-label="Label" />
      </>
    )

    expect(screen.getByLabelText('Notes')).toHaveFocus()
  })

  it('gives the focus to the list of a form that has nothing to type in yet', () => {
    show(<select aria-label="Instance" />)

    expect(screen.getByLabelText('Instance')).toHaveFocus()
  })

  it('moves nothing when there is no field, and nothing breaks as the box goes', () => {
    const { unmount } = show(<p>Loading</p>)

    expect(document.body).toHaveFocus()
    expect(unmount).not.toThrow()
  })
})
