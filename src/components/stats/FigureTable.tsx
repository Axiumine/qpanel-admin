import type { ReactNode } from 'react'

interface FigureRow {
  /** Names the row among the others. */
  readonly key: string
  /** The cells, in the order of the headers. */
  readonly cells: readonly ReactNode[]
}

interface FigureTableProps {
  /** Names the table for a screen reader. */
  label: string
  headers: readonly string[]
  rows: readonly FigureRow[]
}

/** A small table of figures, in the order it is given: nothing to sort and nothing to page, which is what `DataTable` is for. */
export const FigureTable = ({ label, headers, rows }: FigureTableProps) => (
  <div className="overflow-x-auto">
    <table aria-label={label} className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-line">
          {headers.map((header) => (
            <th key={header} scope="col" className="px-3 py-2 font-semibold">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="border-b border-line last:border-b-0">
            {headers.map((header, index) => (
              <td key={header} className="px-3 py-2">
                {row.cells[index]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)
