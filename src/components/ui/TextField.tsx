import type { ComponentProps } from 'react'
import { useId } from 'react'

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string
  /** Help under the field. An `error` replaces it, which is the same sentence's job: say what the field wants. */
  hint?: string | undefined
  /** The reason the field was refused, in words. Announced to a screen reader the moment it appears. */
  error?: string | undefined
}

/**
 * A labelled text input, built to be spread with react-hook-form's `register(...)`: `ref` is a plain prop in React 19, so
 * it reaches the `<input>` without a wrapper.
 *
 * The label is a real `<label for>`, so a click on it focuses the field and a screen reader names the input by it. The
 * hint or the error is tied to the input with `aria-describedby`, and the error is a `role="alert"` so that it is read out
 * when validation puts it there.
 */
export const TextField = ({ label, hint, error, ...input }: TextFieldProps) => {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message === undefined ? undefined : messageId}
        className="rounded-box border border-line bg-surface px-3 py-2 text-sm aria-invalid:border-danger"
      />
      {message === undefined ? null : (
        <p
          id={messageId}
          role={error === undefined ? undefined : 'alert'}
          className={error === undefined ? 'text-xs text-ink-muted' : 'text-xs text-danger'}
        >
          {message}
        </p>
      )}
    </div>
  )
}
