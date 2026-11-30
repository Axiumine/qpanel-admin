import { act, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect } from 'vitest'

import { IconTrash, IconX } from '@/components/ui/icons'

/** The class that tells one look of an icon button from the other two. */
const LOOK_CLASS = { ghost: 'text-ink', primary: 'bg-brand', danger: 'text-danger' } as const

/** What the page holds for an icon, to compare what a button shows with. */
const markupOf = (Icon: () => ReactElement): string => {
  const holder = document.createElement('div')
  holder.innerHTML = renderToStaticMarkup(<Icon />)

  return holder.innerHTML
}

/**
 * The words of the tooltip an element shows when the keyboard reaches it. The element is left without the focus, which closes the
 * tooltip.
 */
export const tooltipOf = (element: HTMLElement): string | null => {
  act(() => {
    element.blur()
    element.focus()
  })
  const text = screen.getByRole('tooltip').textContent
  act(() => {
    element.blur()
  })

  return text
}

/**
 * An action: a square button (or link) that shows that icon and nothing else, and says what it does in a tooltip, never in a `title`
 * (the browser would show a second one). Without a `look` said, the one with the trash is in the danger colour and every other is plain.
 */
export const expectIconButton = (
  element: HTMLElement,
  tooltip: string,
  Icon: () => ReactElement,
  look: keyof typeof LOOK_CLASS = Icon === IconTrash ? 'danger' : 'ghost'
) => {
  expect(element.innerHTML).toBe(markupOf(Icon))
  expect(element).toHaveClass('size-9.5', LOOK_CLASS[look])
  expect(element).not.toHaveAttribute('title')
  expect(tooltipOf(element)).toBe(tooltip)
}

/** The two answers of a dialog that asks before it deletes: the way out, and the primary button that names what it deletes. */
export const expectDeleteAnswers = (dialog: HTMLElement, confirm: string) => {
  expectIconButton(within(dialog).getByRole('button', { name: 'Cancel deletion' }), 'Cancel deletion', IconX)
  expectIconButton(within(dialog).getByRole('button', { name: confirm }), confirm, IconTrash, 'primary')
}

/** An icon button that is switched off says so, and stays an enabled element: a disabled one gets no focus and shows no tooltip. */
export const expectOff = (element: HTMLElement) => {
  expect(element).toHaveAttribute('aria-disabled', 'true')
  expect(element).toBeEnabled()
}

/** An icon button that can be pressed. */
export const expectOn = (element: HTMLElement) => {
  expect(element).not.toHaveAttribute('aria-disabled')
  expect(element).toBeEnabled()
}
