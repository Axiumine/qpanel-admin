import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { useFocusHandover } from '@/lib/useFocusHandover'

/** A button whose own action is what takes it off the page. */
const Going = () => {
  const { ref, arm } = useFocusHandover()

  return (
    <button ref={ref} type="button" onClick={arm}>
      Go
    </button>
  )
}

/** The page of a test, with the button where `around` puts it while `there`. */
const page = (around: (button: ReactNode) => ReactNode, there: boolean) => (
  <>
    <input aria-label="Elsewhere" />
    {around(there ? <Going /> : null)}
  </>
)

/** Renders, and answers what takes the button away: the heading is looked for once React has finished. */
const open = (around: (button: ReactNode) => ReactNode) => {
  const { rerender } = render(page(around, true))
  const button = screen.getByRole('button', { name: 'Go' })

  const remove = async () => {
    await act(async () => {
      rerender(page(around, false))
    })
  }

  return { button, remove }
}

/** A list in a section, as the app draws them: the button is some elements below the heading. */
const inList = (button: ReactNode) => (
  <main>
    <h1>Page</h1>
    <section>
      <div>
        <h2>List</h2>
      </div>
      <ul>
        <li>
          <h3>Row</h3>
          {button}
        </li>
      </ul>
    </section>
  </main>
)

const pressAndFocus = (button: HTMLElement) => {
  act(() => {
    button.focus()
  })
  fireEvent.click(button)
}

describe('useFocusHandover', () => {
  it('gives the focus of a button that goes to the heading of its section, which can then take it', async () => {
    const { button, remove } = open(inList)
    pressAndFocus(button)

    await remove()

    const heading = screen.getByRole('heading', { name: 'List' })
    expect(document.activeElement).toBe(heading)
    expect(heading).toHaveAttribute('tabindex', '-1')
  })

  // A dialog that asked first may not have handed the focus back yet.
  it('does the same when nothing holds the focus', async () => {
    const { button, remove } = open(inList)
    fireEvent.click(button)
    expect(document.activeElement).toBe(document.body)

    await remove()

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'List' }))
  })

  it('moves nothing for a button that goes without having been asked to', async () => {
    const { remove } = open(inList)

    await remove()

    expect(document.activeElement).toBe(document.body)
  })

  it('leaves the focus where the admin has put it since', async () => {
    const { button, remove } = open(inList)
    pressAndFocus(button)
    const elsewhere = screen.getByLabelText('Elsewhere')
    act(() => {
      elsewhere.focus()
    })

    await remove()

    expect(document.activeElement).toBe(elsewhere)
  })

  it('takes the heading of the section above when the whole section goes with the button', async () => {
    const { button, remove } = open((inner) => (
      <section>
        <h2>Outer</h2>
        {inner === null ? null : (
          <section>
            <h3>Inner</h3>
            {inner}
          </section>
        )}
      </section>
    ))
    pressAndFocus(button)

    await remove()

    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Outer' }))
  })

  it.each(['h1', 'h2', 'h3', 'h4', 'h5'] as const)(
    'takes a heading of level %s, of the page where there is no section',
    async (Tag) => {
      const { button, remove } = open((inner) => (
        <main>
          <Tag>Title</Tag>
          <div>{inner}</div>
        </main>
      ))
      pressAndFocus(button)

      await remove()

      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title' }))
    }
  )

  it('moves nothing where no section and no page holds the button', async () => {
    const { button, remove } = open((inner) => (
      <div>
        <h2>Loose</h2>
        {inner}
      </div>
    ))
    pressAndFocus(button)

    await remove()

    expect(document.activeElement).toBe(document.body)
  })
})
