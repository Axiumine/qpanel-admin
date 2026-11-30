import { useState } from 'react'

import type { TextFieldProps } from '@/components/ui/TextField'
import { TextField } from '@/components/ui/TextField'

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'action'> {
  /** What the toggle says it shows and hides ("password"). It tells two toggles on one form apart. */
  subject: string
}

/** An open eye, or the same eye struck through. Decoration only: the button around it carries the words. */
const EyeIcon = ({ struck }: { struck: boolean }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-4"
  >
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
    {struck ? <path d="M4 4l16 16" /> : null}
  </svg>
)

/**
 * A password input with a toggle that shows what was typed.
 *
 * It starts hidden. While shown it is a text input, so spell checking, capitalisation and correction are off: a browser may
 * send the text it checks to a service of its maker. The toggle is a `type="button"`, or pressing it would submit the form.
 */
export const PasswordField = ({ subject, ...field }: PasswordFieldProps) => {
  const [shown, setShown] = useState(false)
  const name = `${shown ? 'Hide' : 'Show'} ${subject}`

  return (
    <TextField
      {...field}
      type={shown ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      action={
        <button
          type="button"
          aria-label={name}
          title={name}
          onClick={() => {
            setShown(!shown)
          }}
          className="absolute inset-y-0 right-0 flex cursor-pointer items-center rounded-box px-3 text-ink-muted hover:text-ink"
        >
          <EyeIcon struck={shown} />
        </button>
      }
    />
  )
}
