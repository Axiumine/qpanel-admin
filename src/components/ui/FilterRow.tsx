import type { ColumnFilter, FilterValue, FilterValues } from '@/lists/filters'
import { FILTER_TEXT_MAX, rangeOf, textOf } from '@/lists/filters'

const CONTROL_CLASS = 'w-full min-w-0 rounded-box border border-line bg-surface px-1 py-1 text-xs font-normal'
const CELL_CLASS = 'border-b border-line px-2 py-1 align-top @3xl:px-3'

interface FilterFieldProps {
  /** The words of the column's header. */
  label: string
  filter: ColumnFilter
  /** What is typed, `undefined` while nothing was. */
  value: FilterValue | undefined
  onChange: (value: FilterValue) => void
}

/**
 * The field or fields of one column's filter, named "Filter <column>". The choices say their words by the `label` attribute, so that
 * a table holds no text but its own.
 */
const FilterField = ({ label, filter, value, onChange }: FilterFieldProps) => {
  const name = `Filter ${label}`

  if (filter.kind === 'text') {
    return (
      <input
        type="text"
        aria-label={name}
        maxLength={FILTER_TEXT_MAX}
        size={1}
        value={textOf(value)}
        onChange={(event) => {
          onChange(event.target.value)
        }}
        className={CONTROL_CLASS}
      />
    )
  }

  if (filter.kind === 'choice') {
    return (
      <select
        aria-label={name}
        value={textOf(value)}
        onChange={(event) => {
          onChange(event.target.value)
        }}
        className={CONTROL_CLASS}
      >
        <option value="" label="All" />
        {filter.options.map((option) => (
          <option key={option.value} value={option.value} label={option.label} />
        ))}
      </select>
    )
  }

  const { from, to } = rangeOf(value)
  const [low, high] = filter.kind === 'date' ? ['from', 'to'] : ['min', 'max']
  // A price is typed the locale's way, which a number field does not take.
  const money = (filter as { readonly money?: boolean }).money === true
  const type = filter.kind === 'date' ? 'date' : money ? 'text' : 'number'
  const end = (words: string, text: string, change: (typed: string) => FilterValue) => (
    <input
      type={type}
      inputMode={money ? 'decimal' : undefined}
      aria-label={`${name} ${words}`}
      title={`${name} ${words}`}
      placeholder={words}
      size={1}
      value={text}
      onChange={(event) => {
        onChange(change(event.target.value))
      }}
      className={CONTROL_CLASS}
    />
  )

  return (
    <div className="flex min-w-16 flex-col gap-1">
      {end(low as string, from, (typed) => ({ from: typed, to }))}
      {end(high as string, to, (typed) => ({ from, to: typed }))}
    </div>
  )
}

/** One column as the row of filters has it. A column of buttons has no filter. */
export interface FilterColumn {
  readonly key: string
  readonly label: string
  readonly filter: ColumnFilter | undefined
}

interface FilterRowProps {
  /** Every column of the table, in the order of its headers. */
  columns: readonly FilterColumn[]
  values: FilterValues
  onFilter: (column: string, value: FilterValue) => void
  /** The classes of an empty cell after the columns: the one over the buttons of a table that lists only its columns of data. */
  end?: string
}

/**
 * The row of filters under the headers of a table, in every table. In the stacked layout of a narrow one each filter says which it is
 * over its field (`data-label`, `styles.css`), as a cell does.
 */
export const FilterRow = ({ columns, values, onFilter, end }: FilterRowProps) => (
  <tr className="filters">
    {columns.map(({ key, label, filter }) =>
      filter === undefined ? (
        <td key={key} className={CELL_CLASS} />
      ) : (
        <td key={key} data-label={`Filter ${label}`} className={CELL_CLASS}>
          <FilterField
            label={label}
            filter={filter}
            value={values[key]}
            onChange={(value) => {
              onFilter(key, value)
            }}
          />
        </td>
      )
    )}
    {end === undefined ? null : <td className={end} />}
  </tr>
)
