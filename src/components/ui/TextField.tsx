import type { ComponentProps, ReactNode } from 'react'
import { useId } from 'react'

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  label: string
  /** Help under the field. An `error` replaces it, which is the same sentence's job: say what the field wants. */
  hint?: string | undefined
  /** The reason the field was refused, in words. Announced to a screen reader the moment it appears. */
  error?: string | undefined
  /** Something worth a second look in what is typed. It refuses nothing: the value is saved as it is. */
  warning?: string | undefined
  /** A control that sits inside the right end of the input, such as the toggle of `PasswordField`. It places itself there. */
  action?: ReactNode
  /** A control on the input's own line, after it, such as the button that removes what is stored. */
  beside?: ReactNode
  /** Refused along with another field, which holds the sentence: drawn as refused, with no message of its own. */
  invalid?: boolean | undefined
}

const INPUT_CLASS = 'rounded-box border border-line bg-surface px-3 py-2 text-sm'

// The button of a file chooser, which the stylesheet's reset leaves looking like text. Its words are the browser's own.
const FILE_CLASS =
  'file:mr-3 file:cursor-pointer file:rounded-box file:border file:border-line file:bg-canvas file:px-3 file:py-1 file:font-semibold file:text-ink'

/**
 * A labelled text input, built to be spread with react-hook-form's `register(...)`: `ref` is a plain prop in React 19, so
 * it reaches the `<input>` without a wrapper.
 *
 * The label is a real `<label for>`, so a click on it focuses the field and a screen reader names the input by it. The
 * hint or the error is tied to the input with `aria-describedby`, and the error is a `role="alert"` so that it is read out
 * when validation puts it there.
 */
export const TextField = ({ label, hint, error, warning, action, beside, invalid = false, ...input }: TextFieldProps) => {
  const id = useId()
  const messageId = `${id}-message`
  const warningId = `${id}-warning`
  const message = error ?? hint
  const describedBy = [message === undefined ? '' : messageId, warning === undefined ? '' : warningId].join(' ').trim()
  const control = (
    <input
      {...input}
      id={id}
      aria-invalid={invalid || error !== undefined}
      aria-describedby={describedBy || undefined}
      // `pr-10` keeps the text clear of the action: Tailwind emits the one-side utility after `px-3`, so it wins.
      className={[INPUT_CLASS, action === undefined ? '' : 'pr-10', input.type === 'file' ? FILE_CLASS : ''].join(' ').trim()}
    />
  )
  const box =
    action === undefined ? (
      control
    ) : (
      <div className="relative flex flex-col">
        {control}
        {action}
      </div>
    )

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {beside === undefined ? (
        box
      ) : (
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col">{box}</div>
          {beside}
        </div>
      )}
      {message === undefined ? null : (
        <p
          id={messageId}
          role={error === undefined ? undefined : 'alert'}
          className={error === undefined ? 'text-xs text-ink-muted' : 'text-xs text-danger'}
        >
          {message}
        </p>
      )}
      {warning === undefined ? null : (
        <p id={warningId} role="status" className="border-l-4 border-warning pl-2 text-xs">
          {warning}
        </p>
      )}
    </div>
  )
}
