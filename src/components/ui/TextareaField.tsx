import type { ComponentProps, ReactNode } from 'react'
import { useId } from 'react'

export interface TextareaFieldProps extends Omit<ComponentProps<'textarea'>, 'id'> {
  label: string
  /** The reason the field was refused, in words. Announced to a screen reader the moment it appears. */
  error?: string | undefined
  /** A control after the text area, at the height of its first line, such as the button that removes what is stored. */
  beside?: ReactNode
}

/** `TextField` for several lines: a real label, and an error tied to the field with `aria-describedby`. */
export const TextareaField = ({ label, error, beside, ...input }: TextareaFieldProps) => {
  const id = useId()
  const messageId = `${id}-message`
  const area = (
    <textarea
      {...input}
      id={id}
      aria-invalid={error !== undefined}
      aria-describedby={error === undefined ? undefined : messageId}
      className="min-h-24 rounded-box border border-line bg-surface px-3 py-2 text-sm aria-invalid:border-danger"
    />
  )

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {beside === undefined ? (
        area
      ) : (
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-col">{area}</div>
          {beside}
        </div>
      )}
      {error === undefined ? null : (
        <p id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
