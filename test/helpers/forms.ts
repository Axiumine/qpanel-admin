import { fireEvent, screen } from '@testing-library/react'
import { expect } from 'vitest'

/** Types into the field with this label, the way react-hook-form hears it: one `change` event with the whole value. */
export const fill = (label: string, value: string): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

/** Ticks or unticks the checkbox with this label. */
export const tick = (label: string): void => {
  fireEvent.click(screen.getByLabelText(label))
}

/** Presses the button with this name. */
export const press = (name: string): void => {
  fireEvent.click(screen.getByRole('button', { name }))
}

/** A button on a field's own line: the field first, the button after it, and nothing else in that row. */
export const expectOnLineOf = (button: HTMLElement, field: HTMLElement): void => {
  const line = button.parentElement

  expect(line).toHaveClass('flex', 'gap-2')
  expect(line?.childElementCount).toBe(2)
  expect(line?.firstElementChild).toContainElement(field)
  expect(line?.lastElementChild).toBe(button)
}
