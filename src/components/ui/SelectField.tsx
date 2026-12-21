import type { ComponentProps } from 'react'
import { useId } from 'react'

export interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id'> {
  label: string
  /** Help under the field. An `error` replaces it. */
  hint?: string | undefined
  /** The reason the field was refused, in words. Announced to a screen reader the moment it appears. */
  error?: string | undefined
}

/**
 * A labelled `<select>`, built like `TextField` and to be spread with react-hook-form's `register(...)` the same way: the options are
 * its children. The label, the hint and the error are tied to it as they are there.
 */
export const SelectField = ({ label, hint, error, children, ...select }: SelectFieldProps) => {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className="flex max-w-full min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        {...select}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message === undefined ? undefined : messageId}
        // No wider than its room, whatever its longest option says.
        className="max-w-full rounded-box border border-line bg-surface px-3 py-2 text-sm aria-invalid:border-danger"
      >
        {children}
      </select>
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
