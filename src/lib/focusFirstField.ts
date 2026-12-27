/** What takes typed text: a textarea, and an input that is not a switch, a radio button or a file chooser. */
const TEXT_FIELDS = 'textarea, input:not([type="checkbox"], [type="radio"], [type="file"], [type="hidden"])'

/**
 * A `ref` for what a + button opens: its first text field takes the focus, so that it can be typed in at once. A form that asks
 * for a choice before anything is typed (the instance of a new database user) has no text field yet, and its list takes it.
 */
export const focusFirstField = (box: HTMLElement | null) => {
  const field = box?.querySelector<HTMLElement>(TEXT_FIELDS) ?? box?.querySelector<HTMLElement>('select')

  field?.focus()
}
