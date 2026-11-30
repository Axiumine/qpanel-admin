import type { ButtonProps } from '@/components/ui/Button'
import { Button } from '@/components/ui/Button'

interface IconButtonProps extends Omit<ButtonProps, 'variant' | 'shape' | 'aria-label' | 'title'> {
  /** The accessible name: the action, with the row's item when it has one ("Delete example.com"). */
  label: string
  /** The action alone, shown on hover: all that a sighted admin has beside the shape of the icon. */
  tooltip: string
  /** `danger` marks the one action that destroys what the row holds. */
  variant?: 'ghost' | 'danger'
}

/**
 * A button that is nothing but an icon: what every action of a row in a table or a list is.
 *
 * Its child is the icon (`components/ui/icons.tsx`), which is `aria-hidden`, so `label` is the only name it has. With `asChild` its child
 * is a link that holds the icon, which stays a link. It is a `Button` underneath: whatever else it is given goes to the element, the
 * `ref` included, which is what lets it open a `ConfirmDialog`.
 */
export const IconButton = ({ label, tooltip, variant = 'ghost', ...rest }: IconButtonProps) => (
  <Button {...rest} variant={variant} shape="square" aria-label={label} title={tooltip} />
)
