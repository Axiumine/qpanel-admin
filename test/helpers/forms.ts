import { fireEvent, screen } from '@testing-library/react'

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
