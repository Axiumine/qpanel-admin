import type { ReactNode } from 'react'

/**
 * A line across a whole table, under or in the place of a row. What it holds is as wide as the part of the table that is seen, and
 * stays there while the table is scrolled sideways: the box around the table is its measure (`@container`).
 */
export const WideRow = ({ span, children }: { span: number; children: ReactNode }) => (
  <tr className="border-b border-line last:border-b-0">
    <td colSpan={span} className="px-3 py-3">
      <div className="sticky left-3 w-[calc(100cqw-1.5rem)]">{children}</div>
    </td>
  </tr>
)
