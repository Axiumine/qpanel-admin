import { Slot } from '@radix-ui/react-slot'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'destructive' | 'bare'

/** `text` is a button with words in it; `square` is one that holds an icon alone (`IconButton`). */
export type ButtonShape = 'text' | 'square'

// The primary button's border is not seen: it makes both looks the height of an input, so that either one lines up beside a field.
const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'border border-transparent bg-brand text-white hover:bg-brand-strong',
  ghost: 'border border-line bg-surface text-ink hover:bg-canvas',
  danger: 'border border-line bg-surface text-danger hover:bg-canvas',
  // The answer that destroys, where it is the one button of a popup: red all over.
  destructive: 'border border-transparent bg-danger text-white hover:bg-danger/90',
  // No border and no ground of its own: a button inside a box or beside a text, such as copy in a code box, or the close of a dialog.
  bare: 'border border-transparent text-ink-muted hover:text-ink'
}

// Picked from here, never appended to the base: two utilities that set one property are resolved by stylesheet order, not by
// their order in the class attribute. The square is as wide as the other buttons are high (38px), and a crowded row cannot squeeze it.
const SHAPE_CLASS: Record<ButtonShape, string> = {
  text: 'px-4 py-2',
  square: 'size-9.5 shrink-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-50'
}

/**
 * ⚠️ `cursor-pointer` is here on purpose, and is not a default anything gives you. Tailwind's preflight (pulled in by
 * the `@import 'tailwindcss'` at the top of `styles.css`) sets `button { cursor: default }`, so a button shows the
 * arrow until a utility says otherwise. `disabled:cursor-not-allowed` still wins over it: the variant compiles to a
 * `:disabled` selector, one pseudo-class more specific than the bare utility.
 */
const LAYOUT_CLASS = 'inline-flex cursor-pointer items-center justify-center gap-2 rounded-box'

const STATE_CLASS = 'text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  shape?: ButtonShape
  /**
   * Renders the one child it is given (a router `Link`, say) with this button's look and props, instead of a
   * `<button>` of its own: Radix's `Slot`. A link that looks like a button stays a link for the keyboard, the
   * screen reader and the middle click.
   */
  asChild?: boolean
  children: ReactNode
}

/**
 * `type` defaults to `button`, not `submit`.
 *
 * HTML's default is `submit`, which makes every unmarked button inside a form submit it: the classic way a "Show
 * password" toggle ends up posting the login form. Forms opt in explicitly. `asChild` leaves the type to the child:
 * an `<a>` has none.
 */
export const Button = ({ variant = 'primary', shape = 'text', asChild = false, children, ...rest }: ButtonProps) => {
  const className = `${LAYOUT_CLASS} ${SHAPE_CLASS[shape]} ${STATE_CLASS} ${VARIANT_CLASS[variant]}`

  return asChild ? (
    <Slot className={className} {...rest}>
      {children}
    </Slot>
  ) : (
    <button type="button" className={className} {...rest}>
      {children}
    </button>
  )
}
