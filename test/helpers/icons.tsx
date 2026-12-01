import { act, fireEvent, screen, within } from '@testing-library/react'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect } from 'vitest'

import { IconEye, IconEyeOff, IconTrash, IconX } from '@/components/ui/icons'

/** The class that tells one look of a button from the others. */
const LOOK_CLASS = {
  ghost: 'text-ink',
  primary: 'bg-brand',
  danger: 'text-danger',
  destructive: 'bg-danger',
  bare: 'text-ink-muted'
} as const

/** What the page holds for an icon, to compare what a button shows with. */
export const markupOf = (Icon: () => ReactElement): string => {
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

/**
 * A button with a word (a popup's action, the login button): it shows that icon and the word, which is all it says, in no tooltip or
 * `title`. Without a `look` said, the one with the trash is red all over and every other is the primary one.
 */
export const expectWordButton = (
  element: HTMLElement,
  word: string,
  Icon: () => ReactElement,
  look: 'primary' | 'destructive' = Icon === IconTrash ? 'destructive' : 'primary'
) => {
  expect(element.innerHTML).toBe(`${markupOf(Icon)}${word}`)
  expect(element).toHaveClass('px-4', LOOK_CLASS[look])
  expect(element).not.toHaveAttribute('title')
}

/**
 * The two answers of a dialog that asks before it deletes: the cross at the corner that calls it off, and the button with the trash and
 * "Delete", named after what it deletes.
 */
export const expectDeleteAnswers = (dialog: HTMLElement, confirm: string) => {
  expectIconButton(within(dialog).getByRole('button', { name: 'Cancel deletion' }), 'Cancel deletion', IconX, 'bare')
  expectWordButton(within(dialog).getByRole('button', { name: confirm }), 'Delete', IconTrash)
}

/**
 * A password input and its toggle: hidden at first, shown by "Show <subject>" (the eye) and hidden again by "Hide <subject>" (the eye
 * struck through), each button saying its name in its tooltip. It leaves the input hidden, as it found it.
 */
export const expectPasswordToggle = (input: HTMLElement, subject: string) => {
  const toggle = (name: string, Icon: () => ReactElement) => {
    const button = screen.getByRole('button', { name })

    expect(button.innerHTML).toBe(markupOf(Icon))
    expect(button).toHaveAttribute('type', 'button')
    expect(button).not.toHaveAttribute('title')
    expect(tooltipOf(button)).toBe(name)
    fireEvent.click(button)
  }

  expect(input).toHaveAttribute('type', 'password')
  toggle(`Show ${subject}`, IconEye)
  expect(input).toHaveAttribute('type', 'text')
  toggle(`Hide ${subject}`, IconEyeOff)
  expect(input).toHaveAttribute('type', 'password')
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
