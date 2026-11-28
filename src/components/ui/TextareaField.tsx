import type { ComponentProps } from 'react'
import { useId } from 'react'

export interface TextareaFieldProps extends Omit<ComponentProps<'textarea'>, 'id'> {
  label: string
  /** The reason the field was refused, in words. Announced to a screen reader the moment it appears. */
  error?: string | undefined
}

/** `TextField` for several lines: a real label, and an error tied to the field with `aria-describedby`. */
export const TextareaField = ({ label, error, ...input }: TextareaFieldProps) => {
  const id = useId()
  const messageId = `${id}-message`

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        {...input}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : messageId}
        className="min-h-24 rounded-box border border-line bg-surface px-3 py-2 text-sm aria-invalid:border-danger"
      />
      {error === undefined ? null : (
        <p id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
