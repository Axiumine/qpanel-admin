import { eurosToCents } from '@/domains/money'
import type { SortValue } from '@/lists/sortRows'

/**
 * How every table is filtered: each column of data has a field under its header, fit to what the column holds, and all that is typed
 * applies together. A list the service pages is filtered by the service (`toFilterInput`); a table that has all its rows filters them
 * here (`rowPasses`).
 */

/** The longest text a filter takes: the longest the service does. */
export const FILTER_TEXT_MAX = 200

/** The most a whole number of the service is: GraphQL's `Int` is 32 bits. */
const INT_MAX = 2_147_483_647

/** One entry of a column that holds one of a few values. */
export interface FilterOption {
  readonly value: string
  readonly label: string
  /** What the service is asked with where that is not `value`: a boolean. */
  readonly input?: boolean
}

/** What a column is filtered by: a text it contains, one of its values, a range of days or a range of numbers. */
export type ColumnFilter =
  | { readonly kind: 'text' }
  | { readonly kind: 'choice'; readonly options: readonly FilterOption[] }
  | { readonly kind: 'date' }
  | { readonly kind: 'number'; readonly money?: boolean }

export const TEXT_FILTER: ColumnFilter = { kind: 'text' }
export const DATE_FILTER: ColumnFilter = { kind: 'date' }
export const NUMBER_FILTER: ColumnFilter = { kind: 'number' }
/** A number typed in euros and compared in cents. */
export const MONEY_FILTER: ColumnFilter = { kind: 'number', money: true }

/** The column filter of a list the service pages: `field` is the field of the list's `filter` argument it fills. */
export type ListFilter<Input> = ColumnFilter & { readonly field: keyof Input & string }

/** The column filters of such a list, by column. */
export type ListFilters<Input> = Readonly<Partial<Record<string, ListFilter<Input>>>>

/** The two ends of a range as typed, each blank while there is none. */
export interface RangeText {
  readonly from: string
  readonly to: string
}

export type FilterValue = string | RangeText

/** What is typed in the filters of a table, by column. */
export type FilterValues = Readonly<Partial<Record<string, FilterValue>>>

/** The text of a filter that is not a range. */
export const textOf = (value: FilterValue | undefined): string => (typeof value === 'string' ? value : '')

/** The two ends of a filter that is a range. */
export const rangeOf = (value: FilterValue | undefined): RangeText => (typeof value === 'object' ? value : { from: '', to: '' })

/**
 * A whole date of a date field, or `null`. A year typed digit by digit is a date of the year 2 on its way to 2026, which the service
 * refuses: it is no date yet.
 */
const dayOfText = (text: string): string | null => (/^[1-9]\d{3}-\d{2}-\d{2}$/u.test(text) ? text : null)

/** The number of a number field, in cents for money, or `null` while the text is not one the service takes. */
const numberOf = (text: string, money: boolean | undefined): number | null => {
  if (money === true) return eurosToCents(text)

  return /^-?\d+$/u.test(text) && Math.abs(Number(text)) <= INT_MAX ? Number(text) : null
}

/** Both ends of a range as `read` makes them, or `undefined` when neither end is there. */
const endsOf = <End>(value: FilterValue | undefined, read: (text: string) => End | null) => {
  const { from, to } = rangeOf(value)
  const low = read(from)
  const high = read(to)

  return low === null && high === null ? undefined : ([low, high] as const)
}

/** What the service is asked with for one column, or `undefined` for a filter that narrows nothing. */
const inputOf = (filter: ColumnFilter, value: FilterValue | undefined): unknown => {
  if (filter.kind === 'text') return textOf(value).trim() || undefined

  if (filter.kind === 'choice') {
    const chosen = filter.options.find((option) => option.value === value)

    return chosen && (chosen.input ?? chosen.value)
  }

  if (filter.kind === 'date') {
    const ends = endsOf(value, dayOfText)

    return ends && { from: ends[0], to: ends[1] }
  }

  const ends = endsOf(value, (text) => numberOf(text, filter.money))

  return ends && { min: ends[0], max: ends[1] }
}

/**
 * The `filter` argument of a list for what is typed, or `undefined` when nothing narrows it: the request then says nothing of a
 * filter.
 */
export const toFilterInput = <Input>(filters: ListFilters<Input>, values: FilterValues): Input | undefined => {
  const entries = Object.entries(filters as Readonly<Record<string, ListFilter<Input>>>).flatMap(([column, filter]) => {
    const input = inputOf(filter, values[column])

    return input === undefined ? [] : [[filter.field, input] as const]
  })

  return entries.length === 0 ? undefined : (Object.fromEntries(entries) as Input)
}

/** How a table that has all its rows filters a column. */
export type RowFilterKind = 'text' | 'choice' | 'number' | 'money'

/**
 * Whether a row's value in a column passes what is typed in that column's filter. A row with no value passes only a filter that is
 * blank.
 */
export const rowPasses = (kind: RowFilterKind, value: SortValue, typed: FilterValue | undefined): boolean => {
  if (kind === 'text') {
    const term = textOf(typed).trim().toLowerCase()

    // A blank term is in every text, the empty one of a row with no value included.
    return String(value ?? '')
      .toLowerCase()
      .includes(term)
  }

  if (kind === 'choice') {
    const chosen = textOf(typed)

    return chosen === '' || value === chosen
  }

  const { from, to } = rangeOf(typed)
  const min = numberOf(from, kind === 'money')
  const max = numberOf(to, kind === 'money')

  return (min === null || (value !== null && Number(value) >= min)) && (max === null || (value !== null && Number(value) <= max))
}

/**
 * The choices of a column of a table that has all its rows: each value the rows hold, once, and the one chosen even when no row
 * holds it any more, so that a filter that applies is always seen.
 */
export const choicesOf = (values: readonly SortValue[], chosen: string): ColumnFilter => {
  const texts = new Set([...values, chosen].filter((value) => value !== null && value !== '').map(String))

  return {
    kind: 'choice',
    options: [...texts]
      .sort((first, second) => first.localeCompare(second, 'en', { numeric: true }))
      .map((text) => ({ value: text, label: text }))
  }
}
