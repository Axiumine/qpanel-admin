interface OneLineProps {
  /** The text, whole: shown as far as its room goes, and said by the box's tooltip. Never a secret: it is written in an attribute. */
  children: string
  /** The room the text may take, and whatever else it looks like. */
  className: string
}

/** A text on one line, cut with an ellipsis where it is longer than its room, with the whole of it in the box's `title`. */
export const OneLine = ({ children, className }: OneLineProps) => (
  <span title={children} className={`block truncate ${className}`}>
    {children}
  </span>
)
