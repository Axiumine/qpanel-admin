import { useEffect, useState } from 'react'

import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { IconEye, IconEyeOff } from '@/components/ui/icons'
import type { TextFieldProps } from '@/components/ui/TextField'
import { TextField } from '@/components/ui/TextField'
import { Tooltip } from '@/components/ui/Tooltip'

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'action'> {
  /** What the toggle says it shows and hides ("password"). It tells two toggles on one form apart. */
  subject: string
}

/**
 * A password input with a toggle that shows what was typed.
 *
 * It starts hidden, and hides again 30 seconds after it was shown, as a revealed stored secret does; hiding it by hand drops that
 * count, so the next showing has its full time. While shown it is a text input, so spell checking, capitalisation and correction are
 * off: a browser may send the text it checks to a service of its maker. The toggle is a `type="button"`, or pressing it would submit
 * the form.
 */
export const PasswordField = ({ subject, ...field }: PasswordFieldProps) => {
  const [shown, setShown] = useState(false)
  const name = `${shown ? 'Hide' : 'Show'} ${subject}`

  // The count belongs to one showing: the cleanup drops it when the text is hidden, and when the field goes.
  useEffect(() => {
    if (!shown) return undefined

    const timer = setTimeout(() => {
      setShown(false)
    }, REVEAL_VISIBLE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [shown])

  return (
    <TextField
      {...field}
      type={shown ? 'text' : 'password'}
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      action={
        <Tooltip text={name}>
          <button
            type="button"
            aria-label={name}
            onClick={() => {
              setShown(!shown)
            }}
            className="absolute inset-y-0 right-0 flex cursor-pointer items-center rounded-box px-3 text-ink-muted hover:text-ink"
          >
            {shown ? <IconEyeOff /> : <IconEye />}
          </button>
        </Tooltip>
      }
    />
  )
}
