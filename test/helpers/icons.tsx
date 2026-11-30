import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect } from 'vitest'

import { IconTrash } from '@/components/ui/icons'

/** What the page holds for an icon, to compare what a button shows with. */
const markupOf = (Icon: () => ReactElement): string => {
  const holder = document.createElement('div')
  holder.innerHTML = renderToStaticMarkup(<Icon />)

  return holder.innerHTML
}

/**
 * A row's action: a square button (or link) that shows that icon and nothing else, and says the action on hover. Only the one that
 * deletes (the trash) is in the danger colour.
 */
export const expectIconButton = (element: HTMLElement, tooltip: string, Icon: () => ReactElement) => {
  expect(element).toHaveAttribute('title', tooltip)
  expect(element.innerHTML).toBe(markupOf(Icon))
  expect(element).toHaveClass('size-9.5')
  expect(element.classList.contains('text-danger')).toBe(Icon === IconTrash)
}
