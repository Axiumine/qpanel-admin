import { FilterRow } from '@/components/ui/FilterRow'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { ENVIRONMENT_LABEL, type EnvironmentName, ENVIRONMENTS } from '@/domains/environment'
import { ENGINE_LABEL, type EngineName } from '@/instances/engines'
import { capitalised, type EngineWords, PLAIN_WORDS } from '@/instances/words'
import { EMPTY_CELL, formatNumber } from '@/lib/format'
import { useFilteredRows } from '@/lists/useFilteredRows'
import { useSortedRows } from '@/lists/useSortedRows'

/** One of the service's rows: an engine's databases and users in one environment, `null` for the instances that serve several. */
export interface AppDatabaseRow {
  readonly engine: EngineName
  readonly environment: EnvironmentName | null
  readonly databases: number
  readonly users: number
}

/** The columns of figures: each environment, then the instances that serve more than one. */
const COLUMNS = [...ENVIRONMENTS, null] as const

/** A column of the grid: the engine's name, or the figures of an environment (`null`: the shared ones). */
type Column = 'ENGINE' | EnvironmentName | null

const columnLabel = (environment: EnvironmentName | null): string =>
  environment === null ? 'Shared' : ENVIRONMENT_LABEL[environment]

const CELL_CLASS = 'px-2 py-2 @3xl:px-3'
const HEADER_CLASS = `${CELL_CLASS} font-semibold`

/** The databases and users of an engine in a column, as the cell writes them, or `null` where the service has no row for it. */
const figuresOf = (rows: readonly AppDatabaseRow[], engine: EngineName, environment: EnvironmentName | null): string | null => {
  const row = rows.find((candidate) => candidate.engine === engine && candidate.environment === environment)

  return row === undefined ? null : `${formatNumber(row.databases)} / ${formatNumber(row.users)}`
}

/** The databases of an engine in a column, or `null` where the service has no row for it. */
const databasesOf = (rows: readonly AppDatabaseRow[], engine: EngineName, environment: EnvironmentName | null): number | null =>
  rows.find((candidate) => candidate.engine === engine && candidate.environment === environment)?.databases ?? null

interface AppDatabaseGridProps {
  /** The service's rows: one for each engine and environment. */
  rows: readonly AppDatabaseRow[]
  /** The engines to show, a line each. */
  engines: readonly EngineName[]
  /** What the caption calls them: an engine's words on its own page, the plain ones for several engines. */
  words?: EngineWords
}

/**
 * How many application databases and database users there are, by engine and by environment. A column of figures sorts the engines by
 * the databases, then by the users (the numbers in the cell's text compare as numbers), and filters them by the databases.
 */
export const AppDatabaseGrid = ({ rows, engines, words = PLAIN_WORDS }: AppDatabaseGridProps) => {
  const { filters, values, onFilter, filtered } = useFilteredRows(engines, {
    Engine: { kind: 'choice', of: (engine) => ENGINE_LABEL[engine] },
    ...Object.fromEntries(
      COLUMNS.map((environment) => [
        columnLabel(environment),
        { kind: 'number' as const, of: (engine: EngineName) => databasesOf(rows, engine, environment) }
      ])
    )
  })
  const { sort, setSort, sorted } = useSortedRows(filtered, (engine, column: Column) =>
    column === 'ENGINE' ? ENGINE_LABEL[engine] : figuresOf(rows, engine, column)
  )

  return (
    // A narrow grid draws smaller and closer, so that every column stays in sight; the box around the table is its measure.
    <div className="@container overflow-x-auto">
      <table
        aria-label="Application databases by engine and environment"
        className="stacked w-full text-left text-xs @3xl:text-sm"
      >
        <caption className="pb-2 text-left text-xs text-ink-muted">
          {`${capitalised(words.databases)} / ${words.users}. Shared: instances that serve more than one environment. A filter counts the ${words.databases}.`}
        </caption>
        <thead>
          <tr className="border-b border-line">
            <SortableHeader<Column> field="ENGINE" sort={sort} onSort={setSort} className={HEADER_CLASS}>
              Engine
            </SortableHeader>
            {COLUMNS.map((environment) => (
              <SortableHeader<Column>
                key={columnLabel(environment)}
                field={environment}
                sort={sort}
                onSort={setSort}
                className={HEADER_CLASS}
              >
                {columnLabel(environment)}
              </SortableHeader>
            ))}
          </tr>
          <FilterRow
            columns={['Engine', ...COLUMNS.map(columnLabel)].map((label) => ({ key: label, label, filter: filters[label] }))}
            values={values}
            onFilter={onFilter}
          />
        </thead>
        <tbody>
          {sorted.map((engine) => (
            <tr key={engine} className="border-b border-line last:border-b-0">
              <th scope="row" className={`${CELL_CLASS} font-medium`}>
                {ENGINE_LABEL[engine]}
              </th>
              {COLUMNS.map((environment) => (
                <td
                  key={columnLabel(environment)}
                  data-label={columnLabel(environment)}
                  className={`${CELL_CLASS} whitespace-nowrap`}
                >
                  {figuresOf(rows, engine, environment) ?? EMPTY_CELL}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
