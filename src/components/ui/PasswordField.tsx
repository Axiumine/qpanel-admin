import { useEffect, useState } from 'react'

import { REVEAL_VISIBLE_MS } from '@/accounts/useSecretReveal'
import { IconEye, IconEyeOff } from '@/components/ui/icons'
import type { TextFieldProps } from '@/components/ui/TextField'
import { TextField } from '@/components/ui/TextField'
import { Tooltip } from '@/components/ui/Tooltip'

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'action'> {
  /** What the toggle says it shows and hides ("password"). It tells two toggles on one form apart. */
  subject: string
  /**
   * A credential the admin keeps for another system (an account's password, an SSH password, a passphrase, a PIN), not one for
   * this app. A browser's password manager offers to save, and to fill, a `type="password"` input: here it would store what the
   * vault exists to keep apart. See `maskedLikeAPassword`.
   */
  stored?: boolean
}

/** What the common password managers read as "do not offer to save or fill this field". */
const STORED_HINTS = {
  autoComplete: 'off',
  'data-1p-ignore': 'true',
  'data-lpignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other'
} as const

/** The one name the stylesheet masks by: an input that carries it is a text input drawn as dots (`styles.css`). */
export const MASKED_ATTRIBUTE = 'data-masked-secret'

/**
 * Whether this browser can draw a text input as dots (`-webkit-text-security`). Where it can, a stored credential is a text input
 * masked by the stylesheet, which no password manager takes for a password. Where it cannot, the field stays a password input:
 * text shown in clear is worse than a manager's offer to save it, and the manager's own ignore hints are still set.
 */
export const maskedLikeAPassword = (): boolean => typeof CSS !== 'undefined' && CSS.supports('-webkit-text-security', 'disc')

/**
 * A password input with a toggle that shows what was typed.
 *
 * It starts hidden, and hides again 30 seconds after it was shown, as a revealed stored secret does; hiding it by hand drops that
 * count, so the next showing has its full time. While shown it is a text input, so spell checking, capitalisation and correction are
 * off: a browser may send the text it checks to a service of its maker. The toggle is a `type="button"`, or pressing it would submit
 * the form.
 *
 * A `stored` credential is a text input masked by the stylesheet, with the hints that the common password managers read for
 * "leave this field alone" (`data-1p-ignore`, `data-lpignore`, `data-bwignore`, `data-form-type`) and `autocomplete="off"`.
 */
export const PasswordField = ({ subject, stored = false, ...field }: PasswordFieldProps) => {
  const [shown, setShown] = useState(false)
  const masked = stored && maskedLikeAPassword()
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
      type={shown || masked ? 'text' : 'password'}
      {...(stored ? STORED_HINTS : {})}
      {...(masked && !shown ? { [MASKED_ATTRIBUTE]: '' } : {})}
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
