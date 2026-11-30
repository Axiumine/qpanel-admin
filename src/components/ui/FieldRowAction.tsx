import type { ReactNode } from 'react'

/**
 * Holds a button that stands in a row of labelled fields, level with their inputs. The row aligns its items to the top
 * (`items-start`), and the offset (`mt-6`) is a field's label line and the gap under it: a hint or an error under a field then moves
 * nothing, where `items-end` would put the button level with that sentence.
 */
export const FieldRowAction = ({ children }: { children: ReactNode }) => <div className="mt-6 flex">{children}</div>
