import type { Ref } from 'react'

import type { ButtonProps, ButtonVariant } from '@/components/ui/Button'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'

interface IconButtonProps extends Omit<ButtonProps, 'variant' | 'shape' | 'aria-label' | 'aria-disabled' | 'title'> {
  /** The accessible name: the action and what it acts on, with the row's item when it has one ("Delete account alice"). */
  label: string
  /** What the tooltip says, when the name is longer than it needs to be: the action and its object ("Delete account"). */
  tooltip?: string
  /**
   * `primary` is the action a form or a page is for; `danger` marks one that destroys something; `bare` is one inside a box, beside a
   * text or in a corner of a dialog.
   */
  variant?: ButtonVariant
  /** The element itself. */
  ref?: Ref<HTMLButtonElement>
}

/**
 * A button that is nothing but an icon: what every action in the app is.
 *
 * Its child is the icon (`components/ui/icons.tsx`), which is `aria-hidden`, so `label` is the only name it has, and a `Tooltip` says
 * what it does to the eye. With `asChild` its child is a link that holds the icon, which stays a link. It is a `Button` underneath:
 * whatever else it is given goes to the element, the `ref` included, which is what lets it open a `ConfirmDialog`.
 *
 * ⚠️ `disabled` is not the element's attribute: a disabled button gets no pointer and no focus, so its tooltip could never be read. It
 * is `aria-disabled`, which keeps both, and the press is stopped here: no handler runs, and a submit button submits nothing (Enter in a
 * field presses it, so that is stopped too).
 */
export const IconButton = ({
  label,
  tooltip = label,
  variant = 'ghost',
  disabled = false,
  onClick,
  ...rest
}: IconButtonProps) => (
  <Tooltip text={tooltip}>
    <Button
      {...rest}
      variant={variant}
      shape="square"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={(event) => {
        if (disabled) event.preventDefault()
        else onClick?.(event)
      }}
    />
  </Tooltip>
)
